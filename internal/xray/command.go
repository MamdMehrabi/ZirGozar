package xray

import (
	"context"
	"os/exec"
)

// xrayCommand prepares an Xray child process launch. On Windows the helper
// hides the console window so short-lived validation and stats processes do
// not flash a command prompt over the application.
func xrayCommand(binaryPath string, args ...string) *exec.Cmd {
	command := exec.Command(binaryPath, args...)
	hideChildWindow(command)
	return command
}

// xrayCommandContext is xrayCommand with a cancellation context.
func xrayCommandContext(ctx context.Context, binaryPath string, args ...string) *exec.Cmd {
	command := exec.CommandContext(ctx, binaryPath, args...)
	hideChildWindow(command)
	return command
}
