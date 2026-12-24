//go:build !windows

package xray

import "os/exec"

func hideChildWindow(*exec.Cmd) {}
