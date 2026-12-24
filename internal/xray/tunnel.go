package xray

import "fmt"

// checkTunnelPrerequisites validates platform requirements for TUN mode before
// starting Xray, so common failures produce an actionable error instead of a
// process that exits immediately after launch.
func checkTunnelPrerequisites(binaryPath string) error {
	if err := checkTunnelPlatformPrerequisites(binaryPath); err != nil {
		return fmt.Errorf("%w: %w", ErrTunnelUnavailable, err)
	}
	return nil
}
