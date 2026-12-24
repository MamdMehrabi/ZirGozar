//go:build windows

package xray

import (
	"os/exec"
	"syscall"
)

// CREATE_NO_WINDOW starts a console application without allocating a console
// window. HideWindow provides the same result for older Windows versions.
const createNoWindow = 0x08000000

func hideChildWindow(command *exec.Cmd) {
	command.SysProcAttr = &syscall.SysProcAttr{
		HideWindow:    true,
		CreationFlags: createNoWindow,
	}
}
