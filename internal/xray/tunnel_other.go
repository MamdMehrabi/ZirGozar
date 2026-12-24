//go:build !windows && !linux && !darwin

package xray

func checkTunnelPlatformPrerequisites(_ string) error {
	return nil
}
