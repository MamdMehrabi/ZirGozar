//go:build linux

package xray

import (
	"bufio"
	"fmt"
	"os"
	"strconv"
	"strings"
)

const capNetAdmin = 12

func checkTunnelPlatformPrerequisites(_ string) error {
	if os.Geteuid() != 0 && !hasEffectiveCapability(capNetAdmin) {
		return fmt.Errorf("TUN mode requires root privileges or the CAP_NET_ADMIN capability")
	}
	if _, err := os.Stat("/dev/net/tun"); err != nil {
		return fmt.Errorf("/dev/net/tun is unavailable: %v", err)
	}
	return nil
}

func hasEffectiveCapability(capability uint) bool {
	file, err := os.Open("/proc/self/status")
	if err != nil {
		return false
	}
	defer file.Close()

	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		line := scanner.Text()
		if !strings.HasPrefix(line, "CapEff:") {
			continue
		}
		fields := strings.Fields(line)
		if len(fields) < 2 {
			return false
		}
		value, err := strconv.ParseUint(fields[1], 16, 64)
		if err != nil {
			return false
		}
		return value&(1<<capability) != 0
	}
	return false
}
