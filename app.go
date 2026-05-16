package main

import (
	"bufio"
	"context"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"time"

	"github.com/wailsapp/wails/v2/pkg/runtime"
)

// App struct
type App struct {
	ctx context.Context
	mu  sync.Mutex
}

// Package represents a Scoop package
type Package struct {
	Name        string `json:"name"`
	Version     string `json:"version"`
	Source      string `json:"source"`
	Info        string `json:"info"`
	Updated     string `json:"updated"`
	Installed   bool   `json:"installed"`
	Description string `json:"description"`
	Bucket      string `json:"bucket"`
}

// Bucket represents a Scoop bucket
type Bucket struct {
	Name   string `json:"name"`
	Source string `json:"source"`
}

// ScoopConfig represents Scoop configuration
type ScoopConfig struct {
	LastUpdate      string `json:"lastUpdate"`
	ScoopRoot       string `json:"scoopRoot"`
	ScoopGlobalRoot string `json:"scoopGlobalRoot"`
	Proxy           string `json:"proxy"`
	AutoUpdate      bool   `json:"autoUpdate"`
}

// CommandResult represents a command execution result
type CommandResult struct {
	Output  string `json:"output"`
	Success bool   `json:"success"`
	Error   string `json:"error"`
}

type StartupState struct {
	Installed bool       `json:"installed"`
	Version   string     `json:"version"`
	Stats     map[string]int `json:"stats"`
	Buckets   []Bucket   `json:"buckets"`
}

var scoopVersionPattern = regexp.MustCompile(`\d+(?:\.\d+)+`)

// NewApp creates a new App application struct
func NewApp() *App {
	return &App{}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
}

func (a *App) shutdown(ctx context.Context) {}

// WindowMinimize minimizes the window
func (a *App) WindowMinimize() {
	runtime.WindowMinimise(a.ctx)
}

// WindowMaximize toggles maximize
func (a *App) WindowMaximize() {
	if runtime.WindowIsMaximised(a.ctx) {
		runtime.WindowUnmaximise(a.ctx)
	} else {
		runtime.WindowMaximise(a.ctx)
	}
}

// WindowClose closes the window
// GetAppVersion returns the desktop app version
func (a *App) GetAppVersion() string {
	return "0.1.0"
}

func (a *App) newPowerShellCommand(command string) *exec.Cmd {
	return exec.Command("powershell", "-NoLogo", "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", command)
}

func (a *App) newScoopCommand(args ...string) *exec.Cmd {
	return exec.Command("scoop", args...)
}

func trimCommandOutput(out []byte) string {
	return strings.TrimSpace(string(out))
}

func commandErrorResult(out []byte, err error) CommandResult {
	return CommandResult{
		Output:  trimCommandOutput(out),
		Success: false,
		Error:   err.Error(),
	}
}

// runPowerShell runs a PowerShell command and returns result
func (a *App) runPowerShell(command string) CommandResult {
	cmd := a.newPowerShellCommand(command)
	out, err := cmd.CombinedOutput()
	if err != nil {
		return commandErrorResult(out, err)
	}
	return CommandResult{
		Output:  trimCommandOutput(out),
		Success: true,
	}
}

func (a *App) runScoop(args ...string) CommandResult {
	cmd := a.newScoopCommand(args...)
	out, err := cmd.CombinedOutput()
	if err != nil {
		return commandErrorResult(out, err)
	}
	return CommandResult{
		Output:  trimCommandOutput(out),
		Success: true,
	}
}

// runPowerShellStream runs command and streams output via events
func (a *App) runPowerShellStream(eventName, command string) CommandResult {
	cmd := a.newPowerShellCommand(command)
	return a.runStreamCommand(cmd, eventName)
}

func (a *App) runScoopStream(eventName string, args ...string) CommandResult {
	cmd := a.newScoopCommand(args...)
	return a.runStreamCommand(cmd, eventName)
}

func (a *App) runStreamCommand(cmd *exec.Cmd, eventName string) CommandResult {
	stdout, err := cmd.StdoutPipe()
	if err != nil {
		return CommandResult{Success: false, Error: err.Error()}
	}
	stderr, err := cmd.StderrPipe()
	if err != nil {
		return CommandResult{Success: false, Error: err.Error()}
	}

	if err := cmd.Start(); err != nil {
		return CommandResult{Success: false, Error: err.Error()}
	}

	var fullOutput strings.Builder
	var outputMu sync.Mutex
	var streamWg sync.WaitGroup

	stream := func(reader *bufio.Scanner) {
		defer streamWg.Done()
		for reader.Scan() {
			line := reader.Text()
			outputMu.Lock()
			if fullOutput.Len() > 0 {
				fullOutput.WriteByte('\n')
			}
			fullOutput.WriteString(line)
			outputMu.Unlock()
			runtime.EventsEmit(a.ctx, eventName, line)
		}
	}

	stdoutScanner := bufio.NewScanner(stdout)
	stdoutScanner.Buffer(make([]byte, 0, 64*1024), 1024*1024)
	stderrScanner := bufio.NewScanner(stderr)
	stderrScanner.Buffer(make([]byte, 0, 64*1024), 1024*1024)

	streamWg.Add(2)
	go stream(stdoutScanner)
	go stream(stderrScanner)
	streamWg.Wait()

	if err := cmd.Wait(); err != nil {
		return CommandResult{
			Output:  strings.TrimSpace(fullOutput.String()),
			Success: false,
			Error:   err.Error(),
		}
	}

	return CommandResult{
		Output:  strings.TrimSpace(fullOutput.String()),
		Success: true,
	}
}

func (a *App) parseScoopVersion(output string) string {
	for _, line := range strings.Split(output, "\n") {
		line = strings.TrimSpace(line)
		if line == "" {
			continue
		}
		if match := scoopVersionPattern.FindString(line); match != "" {
			return match
		}
	}

	return ""
}

// CheckScoopInstalled checks if Scoop is installed
func (a *App) CheckScoopInstalled() bool {
	result := a.runScoop("--version")
	return result.Success
}

// GetScoopVersion returns Scoop version
func (a *App) GetScoopVersion() string {
	result := a.runScoop("--version")
	if !result.Success {
		return ""
	}

	return a.parseScoopVersion(result.Output)
}

func (a *App) getStatsAndBuckets() (map[string]int, []Bucket) {
	installed := a.GetInstalledPackages()
	buckets := a.GetBuckets()
	updates := a.ScoopStatus()

	return map[string]int{
		"installed": len(installed),
		"buckets":   len(buckets),
		"updates":   len(updates),
	}, buckets
}

func (a *App) GetStartupState() StartupState {
	result := a.runScoop("--version")
	if !result.Success {
		return StartupState{
			Installed: false,
			Version:   "",
			Stats:     map[string]int{"installed": 0, "buckets": 0, "updates": 0},
			Buckets:   []Bucket{},
		}
	}

	stats, buckets := a.getStatsAndBuckets()
	return StartupState{
		Installed: true,
		Version:   a.parseScoopVersion(result.Output),
		Stats:     stats,
		Buckets:   buckets,
	}
}

// InstallScoop installs Scoop
func (a *App) InstallScoop() CommandResult {
	command := `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser -Force; irm get.scoop.sh | iex`
	return a.runPowerShellStream("install:output", command)
}

// GetInstalledPackages returns list of installed packages
func (a *App) GetInstalledPackages() []Package {
	result := a.runScoop("list")
	if !result.Success {
		return []Package{}
	}
	return parsePackageList(result.Output, true)
}

// SearchPackages searches for packages
func (a *App) SearchPackages(query string) []Package {
	result := a.runScoop("search", query)
	if !result.Success {
		return []Package{}
	}
	return parsePackageList(result.Output, false)
}

// InstallPackage installs a package
func (a *App) InstallPackage(name string) CommandResult {
	return a.runScoopStream("install:output", "install", name)
}

// UninstallPackage uninstalls a package
func (a *App) UninstallPackage(name string) CommandResult {
	return a.runScoopStream("install:output", "uninstall", name)
}

// UpdatePackage updates a specific package
func (a *App) UpdatePackage(name string) CommandResult {
	return a.runScoopStream("install:output", "update", name)
}

// UpdateAllPackages updates all packages
func (a *App) UpdateAllPackages() CommandResult {
	return a.runScoopStream("install:output", "update", "*")
}

// RunCommand runs a raw PowerShell command from terminal page
func (a *App) RunCommand(command string) CommandResult {
	return a.runPowerShellStream("install:output", command)
}

// GetBuckets returns list of buckets
func (a *App) GetBuckets() []Bucket {
	result := a.runScoop("bucket", "list")
	if !result.Success {
		return []Bucket{}
	}
	return parseBucketList(result.Output)
}

// AddBucket adds a bucket
func (a *App) AddBucket(name string, url string) CommandResult {
	if url != "" {
		return a.runScoop("bucket", "add", name, url)
	}
	return a.runScoop("bucket", "add", name)
}

// RemoveBucket removes a bucket
func (a *App) RemoveBucket(name string) CommandResult {
	return a.runScoop("bucket", "rm", name)
}

// GetKnownBuckets returns list of known buckets
func (a *App) GetKnownBuckets() []Bucket {
	result := a.runScoop("bucket", "known")
	if !result.Success {
		return []Bucket{}
	}
	buckets := []Bucket{}
	lines := strings.Split(result.Output, "\n")
	for _, line := range lines {
		line = strings.TrimSpace(line)
		if line != "" {
			buckets = append(buckets, Bucket{Name: line, Source: ""})
		}
	}
	return buckets
}

// GetScoopConfig returns Scoop configuration
func (a *App) GetScoopConfig() ScoopConfig {
	config := ScoopConfig{}

	// Get scoop root
	homeDir, _ := os.UserHomeDir()
	scoopRoot := filepath.Join(homeDir, "scoop")
	if envRoot := os.Getenv("SCOOP"); envRoot != "" {
		scoopRoot = envRoot
	}
	config.ScoopRoot = scoopRoot

	// Get global root
	globalRoot := `C:\ProgramData\scoop`
	if envGlobal := os.Getenv("SCOOP_GLOBAL"); envGlobal != "" {
		globalRoot = envGlobal
	}
	config.ScoopGlobalRoot = globalRoot

	// Get proxy
	proxyResult := a.runPowerShell("scoop config proxy")
	if proxyResult.Success && !strings.Contains(proxyResult.Output, "not set") {
		config.Proxy = strings.TrimSpace(proxyResult.Output)
	}

	// Get last update
	updateResult := a.runPowerShell("scoop config lastupdate")
	if updateResult.Success {
		config.LastUpdate = strings.TrimSpace(updateResult.Output)
	}

	return config
}

// SetScoopProxy sets Scoop proxy
func (a *App) SetScoopProxy(proxy string) CommandResult {
	if proxy == "" {
		return a.runPowerShell("scoop config rm proxy")
	}
	return a.runPowerShell(fmt.Sprintf("scoop config proxy %s", proxy))
}

// CleanupScoop runs scoop cleanup
func (a *App) CleanupScoop() CommandResult {
	return a.runScoopStream("install:output", "cleanup", "*")
}

// ScoopStatus returns scoop status
func (a *App) ScoopStatus() []Package {
	result := a.runScoop("status")
	if !result.Success {
		return []Package{}
	}
	return parseStatusList(result.Output)
}

// GetPackageInfo returns detailed info about a package
func (a *App) GetPackageInfo(name string) string {
	result := a.runScoop("info", name)
	return result.Output
}

// GetSystemInfo returns system information
func (a *App) GetSystemInfo() map[string]string {
	info := map[string]string{}

	results := map[string]string{
		"os":       "$([System.Environment]::OSVersion.VersionString)",
		"arch":     "$env:PROCESSOR_ARCHITECTURE",
		"user":     "$env:USERNAME",
		"computer": "$env:COMPUTERNAME",
		"pwsh":     "$PSVersionTable.PSVersion.ToString()",
		"git":      "(git --version 2>$null) -replace 'git version ',''",
	}

	for key, cmd := range results {
		r := a.runPowerShell(cmd)
		if r.Success {
			info[key] = strings.TrimSpace(r.Output)
		}
	}

	return info
}

// GetStats returns package statistics
func (a *App) GetStats() map[string]int {
	stats, _ := a.getStatsAndBuckets()
	return stats
}

// ExportPackageList exports installed packages to JSON
func (a *App) ExportPackageList() string {
	packages := a.GetInstalledPackages()
	data, err := json.MarshalIndent(packages, "", "  ")
	if err != nil {
		return "[]"
	}
	return string(data)
}

// --- Parse helpers ---

func parsePackageList(output string, installed bool) []Package {
	packages := []Package{}
	seen := map[string]struct{}{}
	lines := strings.Split(output, "\n")

	inTable := false
	for _, line := range lines {
		line = strings.TrimSpace(line)
		if strings.HasPrefix(line, "---") || strings.HasPrefix(line, "Name") {
			inTable = true
			continue
		}
		if !inTable || line == "" {
			continue
		}

		fields := strings.Fields(line)
		if len(fields) < 2 {
			continue
		}
		if !looksLikeVersion(fields[1]) {
			continue
		}

		pkg := Package{
			Name:      fields[0],
			Version:   fields[1],
			Installed: installed,
		}

		if len(fields) >= 3 && !looksLikeDateOrTime(fields[2]) {
			pkg.Source = fields[2]
			pkg.Bucket = fields[2]
		}
		if len(fields) >= 4 {
			pkg.Updated = strings.Join(fields[3:], " ")
		} else if len(fields) >= 3 && looksLikeDateOrTime(fields[2]) {
			pkg.Updated = strings.Join(fields[2:], " ")
		}

		key := pkg.Name + "\x00" + pkg.Bucket
		if _, exists := seen[key]; exists {
			continue
		}
		seen[key] = struct{}{}
		packages = append(packages, pkg)
	}
	return packages
}

func parseBucketList(output string) []Bucket {
	buckets := []Bucket{}
	lines := strings.Split(output, "\n")
	for _, line := range lines {
		line = strings.TrimSpace(line)
		if line == "" {
			continue
		}
		fields := strings.Fields(line)
		b := Bucket{Name: fields[0]}
		if len(fields) >= 2 {
			source := fields[1]
			if strings.HasPrefix(source, "http://") || strings.HasPrefix(source, "https://") {
				b.Source = source
				buckets = append(buckets, b)
			}
		}
	}
	return buckets
}

func parseStatusList(output string) []Package {
	packages := []Package{}
	lines := strings.Split(output, "\n")
	inTable := false
	for _, line := range lines {
		line = strings.TrimSpace(line)
		if strings.HasPrefix(line, "---") || strings.HasPrefix(line, "Name") {
			inTable = true
			continue
		}
		if !inTable || line == "" {
			continue
		}
		fields := strings.Fields(line)
		if len(fields) >= 2 {
			packages = append(packages, Package{
				Name:      fields[0],
				Version:   fields[1],
				Installed: true,
			})
		}
	}
	return packages
}

func looksLikeVersion(value string) bool {
	if value == "" {
		return false
	}
	if strings.EqualFold(value, "version") {
		return false
	}
	return scoopVersionPattern.MatchString(value)
}

func looksLikeDateOrTime(value string) bool {
	if value == "" {
		return false
	}
	if strings.Contains(value, ":") || strings.Contains(value, "/") || strings.Contains(value, "-") {
		return true
	}
	lower := strings.ToLower(value)
	return strings.HasSuffix(lower, "am") || strings.HasSuffix(lower, "pm")
}

// Ping for health check
func (a *App) Ping() string {
	return "pong:" + time.Now().Format(time.RFC3339)
}
