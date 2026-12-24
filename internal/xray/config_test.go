package xray

import (
	"encoding/json"
	"errors"
	"testing"
)

func TestInstrumentConfigPreservesAndEnablesStats(t *testing.T) {
	input := `{"api":{"tag":"custom-api","services":["HandlerService"]},"policy":{"system":{"statsInboundUplink":false}},"outbounds":[{"tag":"proxy"}]}`
	got, err := instrumentConfig(input, "127.0.0.1:12345")
	if err != nil {
		t.Fatalf("instrumentConfig(): %v", err)
	}
	var config map[string]any
	if err := json.Unmarshal(got, &config); err != nil {
		t.Fatalf("decode instrumented config: %v", err)
	}
	api := config["api"].(map[string]any)
	if api["tag"] != "custom-api" || api["listen"] != "127.0.0.1:12345" {
		t.Fatalf("api settings = %#v", api)
	}
	services := api["services"].([]any)
	if len(services) != 2 || services[0] != "HandlerService" || services[1] != "StatsService" {
		t.Fatalf("api services = %#v", services)
	}
	policy := config["policy"].(map[string]any)
	system := policy["system"].(map[string]any)
	if system["statsInboundUplink"] != false || system["statsOutboundUplink"] != true || system["statsOutboundDownlink"] != true {
		t.Fatalf("system policy = %#v", system)
	}
	if _, ok := config["stats"].(map[string]any); !ok {
		t.Fatalf("stats field missing or invalid: %#v", config["stats"])
	}
}

func TestInstrumentConfigRejectsInvalidInput(t *testing.T) {
	for _, input := range []string{"", `[]`, `{invalid}`, `{} {}`} {
		if _, err := instrumentConfig(input, "127.0.0.1:12345"); !errors.Is(err, ErrInvalidConfig) {
			t.Errorf("instrumentConfig(%q) error = %v, want ErrInvalidConfig", input, err)
		}
	}
}

func TestParseTrafficCounters(t *testing.T) {
	output := `{"stat":[{"name":"outbound>>>proxy>>>traffic>>>uplink","value":1200},{"name":"outbound>>>direct>>>traffic>>>uplink","value":300},{"name":"outbound>>>proxy>>>traffic>>>downlink","value":4500},{"name":"other>>>traffic>>>uplink","value":99}]}`
	upload, download := parseTrafficCounters(output)
	if upload != 1500 || download != 4500 {
		t.Fatalf("parseTrafficCounters() = (%d, %d), want (1500, 4500)", upload, download)
	}
}

func TestParseTrafficCountersForConfiguredOutbounds(t *testing.T) {
	output := `{"stat":[{"name":"outbound>>>proxy>>>traffic>>>uplink","value":1200},{"name":"outbound>>>proxy>>>traffic>>>downlink","value":4500},{"name":"outbound>>>proxy-backup>>>traffic>>>uplink","value":300},{"name":"inbound>>>local-socks>>>traffic>>>uplink","value":999}]}`
	upload, download := parseTrafficCountersForTags(output, []string{"proxy"})
	if upload != 1200 || download != 4500 {
		t.Fatalf("parseTrafficCountersForTags() = (%d, %d), want (1200, 4500)", upload, download)
	}
}

func TestConfigFromURIUsesZirGozarTunnelName(t *testing.T) {
	configJSON, err := configFromURIWithOptions("vless://11111111-1111-4111-8111-111111111111@proxy.example:443", "tunnel", "")
	if err != nil {
		t.Fatalf("configFromURIWithOptions() error = %v", err)
	}
	var config map[string]any
	if err := json.Unmarshal([]byte(configJSON), &config); err != nil {
		t.Fatalf("decode generated config: %v", err)
	}
	inbounds := config["inbounds"].([]any)
	inbound := inbounds[0].(map[string]any)
	settings := inbound["settings"].(map[string]any)
	if got := settings["name"]; got != "zirgozar0" {
		t.Fatalf("tunnel settings.name = %v, want %q", got, "zirgozar0")
	}
	if got := settings["autoOutboundsInterface"]; got != "auto" {
		t.Fatalf("tunnel settings.autoOutboundsInterface = %v, want %q", got, "auto")
	}
	routes, ok := settings["autoSystemRoutingTable"].([]any)
	if !ok || len(routes) != 2 || routes[0] != "0.0.0.0/0" || routes[1] != "::/0" {
		t.Fatalf("tunnel settings.autoSystemRoutingTable = %#v", settings["autoSystemRoutingTable"])
	}
	gateways, ok := settings["gateway"].([]any)
	if !ok || len(gateways) != 2 {
		t.Fatalf("tunnel settings.gateway = %#v", settings["gateway"])
	}
	dns, ok := settings["dns"].([]any)
	if !ok || len(dns) != 2 {
		t.Fatalf("tunnel settings.dns = %#v", settings["dns"])
	}
	leaks, ok := settings["autoSystemWfpBlockLeak"].([]any)
	if !ok || len(leaks) != 2 {
		t.Fatalf("tunnel settings.autoSystemWfpBlockLeak = %#v", settings["autoSystemWfpBlockLeak"])
	}
}
