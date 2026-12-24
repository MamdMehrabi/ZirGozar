//go:build windows

package xray

import (
	"fmt"
	"os"
	"path/filepath"

	"golang.org/x/sys/windows"
)

func checkTunnelPlatformPrerequisites(binaryPath string) error {
	if !windows.GetCurrentProcessToken().IsElevated() {
		return fmt.Errorf("restart ZirGozar as Administrator to use TUN mode")
	}
	if binaryPath != "" {
		if _, err := os.Stat(filepath.Join(filepath.Dir(binaryPath), "wintun.dll")); err != nil {
			return fmt.Errorf("wintun.dll is missing next to the Xray executable; rebuild with scripts/download-xray.sh")
		}
	}
	return nil
}
