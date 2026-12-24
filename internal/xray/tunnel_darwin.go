//go:build darwin

package xray

import (
	"fmt"
	"os"
)

func checkTunnelPlatformPrerequisites(_ string) error {
	if os.Geteuid() != 0 {
		return fmt.Errorf("TUN mode requires root privileges on macOS")
	}
	return nil
}
