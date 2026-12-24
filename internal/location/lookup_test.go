package location

import "testing"

func TestLookupRejectsUnsupportedMode(t *testing.T) {
	if _, err := Lookup("config", "", ""); err == nil {
		t.Fatal("Lookup() error = nil, want unsupported-mode error")
	}
}

func TestValidateProxyAddress(t *testing.T) {
	tests := []struct {
		name    string
		mode    string
		address string
		wantErr bool
	}{
		{name: "loopback proxy", mode: "proxy", address: "127.0.0.1:10808"},
		{name: "private LAN", mode: "lan", address: "192.168.1.4:10808"},
		{name: "public proxy rejected", mode: "proxy", address: "8.8.8.8:10808", wantErr: true},
		{name: "public LAN rejected", mode: "lan", address: "8.8.8.8:10808", wantErr: true},
		{name: "invalid port", mode: "proxy", address: "127.0.0.1:70000", wantErr: true},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			_, err := validateProxyAddress(test.mode, test.address)
			if (err != nil) != test.wantErr {
				t.Fatalf("validateProxyAddress() error = %v, wantErr %v", err, test.wantErr)
			}
		})
	}
}
