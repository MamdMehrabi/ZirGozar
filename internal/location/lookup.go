package location

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"

	"golang.org/x/net/proxy"
)

type Result struct {
	IP          string  `json:"ip"`
	Country     string  `json:"country"`
	CountryCode string  `json:"countryCode"`
	City        string  `json:"city"`
	Region      string  `json:"region"`
	ISP         string  `json:"isp"`
	Latitude    float64 `json:"latitude"`
	Longitude   float64 `json:"longitude"`
}

type response struct {
	Success     bool    `json:"success"`
	IP          string  `json:"ip"`
	Country     string  `json:"country"`
	CountryCode string  `json:"country_code"`
	City        string  `json:"city"`
	Region      string  `json:"region"`
	Latitude    float64 `json:"latitude"`
	Longitude   float64 `json:"longitude"`
	Connection  struct {
		ISP string `json:"isp"`
	} `json:"connection"`
}

func Lookup(mode, proxyAddress, configPath string) (Result, error) {
	transport := &http.Transport{}
	configureSOCKS := func(address string) error {
		dialer, err := proxy.SOCKS5("tcp", address, nil, &net.Dialer{Timeout: 4 * time.Second})
		if err != nil {
			return fmt.Errorf("location: configure Xray proxy: %w", err)
		}
		transport.DialContext = func(ctx context.Context, network, target string) (net.Conn, error) {
			return dialer.Dial(network, target)
		}
		return nil
	}
	switch mode {
	case "proxy", "lan":
		address, err := validateProxyAddress(mode, proxyAddress)
		if err != nil {
			return Result{}, err
		}
		if err := configureSOCKS(address); err != nil {
			return Result{}, err
		}
	case "tunnel":
	case "config":
		inbound, err := readConfigEgress(configPath)
		if err != nil {
			return Result{}, err
		}
		switch inbound.protocol {
		case "socks":
			if err := configureSOCKS(inbound.address); err != nil {
				return Result{}, err
			}
		case "http":
			transport.Proxy = http.ProxyURL(&url.URL{Scheme: "http", Host: inbound.address})
		case "tun":
		default:
			return Result{}, fmt.Errorf("location: config has no supported egress inbound")
		}
	default:
		return Result{}, fmt.Errorf("location: unsupported connection mode")
	}
	defer transport.CloseIdleConnections()

	client := &http.Client{Transport: transport, Timeout: 9 * time.Second}
	ctx, cancel := context.WithTimeout(context.Background(), 9*time.Second)
	defer cancel()
	request, err := http.NewRequestWithContext(ctx, http.MethodGet, "https://ipwho.is/", nil)
	if err != nil {
		return Result{}, fmt.Errorf("location: create request: %w", err)
	}
	request.Header.Set("Accept", "application/json")
	resp, err := client.Do(request)
	if err != nil {
		return Result{}, fmt.Errorf("location: query egress IP: %w", err)
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return Result{}, fmt.Errorf("location: lookup service returned HTTP %d", resp.StatusCode)
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, 64*1024))
	if err != nil {
		return Result{}, fmt.Errorf("location: read lookup response: %w", err)
	}
	var decoded response
	if err := json.Unmarshal(data, &decoded); err != nil {
		return Result{}, fmt.Errorf("location: decode lookup response: %w", err)
	}
	if !decoded.Success || net.ParseIP(decoded.IP) == nil || strings.TrimSpace(decoded.Country) == "" {
		return Result{}, fmt.Errorf("location: lookup service could not locate the egress IP")
	}
	if math.IsNaN(decoded.Latitude) || math.IsInf(decoded.Latitude, 0) || decoded.Latitude < -90 || decoded.Latitude > 90 ||
		math.IsNaN(decoded.Longitude) || math.IsInf(decoded.Longitude, 0) || decoded.Longitude < -180 || decoded.Longitude > 180 {
		return Result{}, fmt.Errorf("location: lookup service returned invalid coordinates")
	}
	return Result{
		IP:          decoded.IP,
		Country:     decoded.Country,
		CountryCode: strings.ToUpper(decoded.CountryCode),
		City:        decoded.City,
		Region:      decoded.Region,
		ISP:         decoded.Connection.ISP,
		Latitude:    decoded.Latitude,
		Longitude:   decoded.Longitude,
	}, nil
}

type configInbound struct {
	Protocol string          `json:"protocol"`
	Listen   string          `json:"listen"`
	Port     json.RawMessage `json:"port"`
}

type configEgress struct {
	protocol string
	address  string
}

func readConfigEgress(configPath string) (configEgress, error) {
	if strings.TrimSpace(configPath) == "" {
		return configEgress{}, fmt.Errorf("location: config path is empty")
	}
	data, err := os.ReadFile(configPath)
	if err != nil {
		return configEgress{}, fmt.Errorf("location: read Xray config: %w", err)
	}
	if len(data) > 8*1024*1024 {
		return configEgress{}, fmt.Errorf("location: Xray config is too large to inspect")
	}
	var config struct {
		Inbounds []configInbound `json:"inbounds"`
	}
	if err := json.Unmarshal(data, &config); err != nil {
		return configEgress{}, fmt.Errorf("location: parse Xray config: %w", err)
	}
	var hasTunnel bool
	for _, inbound := range config.Inbounds {
		protocol := strings.ToLower(strings.TrimSpace(inbound.Protocol))
		if protocol == "tun" {
			hasTunnel = true
			continue
		}
		if protocol != "socks" && protocol != "http" {
			continue
		}
		portText := strings.TrimSpace(string(inbound.Port))
		if strings.HasPrefix(portText, `"`) {
			if err := json.Unmarshal(inbound.Port, &portText); err != nil {
				continue
			}
		}
		port, err := strconv.Atoi(portText)
		if err != nil || port < 1 || port > 65535 {
			continue
		}
		host := strings.TrimSpace(inbound.Listen)
		if host == "" || host == "0.0.0.0" || host == "::" {
			host = "127.0.0.1"
		}
		address, err := validateConfigAddress(host, port)
		if err == nil {
			return configEgress{protocol: protocol, address: address}, nil
		}
	}
	if hasTunnel {
		return configEgress{protocol: "tun"}, nil
	}
	return configEgress{}, fmt.Errorf("location: config has no local SOCKS, HTTP, or TUN inbound")
}

func validateConfigAddress(host string, port int) (string, error) {
	ip := net.ParseIP(host)
	if host != "localhost" && (ip == nil || (!ip.IsLoopback() && !ip.IsPrivate()) || ip.IsLinkLocalUnicast()) {
		return "", fmt.Errorf("location: config inbound must use a local or private address")
	}
	return net.JoinHostPort(host, strconv.Itoa(port)), nil
}

func validateProxyAddress(mode, address string) (string, error) {
	host, portText, err := net.SplitHostPort(strings.TrimSpace(address))
	if err != nil {
		return "", fmt.Errorf("location: invalid Xray listener address")
	}
	port, err := strconv.Atoi(portText)
	if err != nil || port < 1 || port > 65535 {
		return "", fmt.Errorf("location: invalid Xray listener port")
	}
	ip := net.ParseIP(host)
	if mode == "proxy" && host != "localhost" && (ip == nil || !ip.IsLoopback()) {
		return "", fmt.Errorf("location: proxy listener must be on loopback")
	}
	if mode == "lan" && (ip == nil || !ip.IsPrivate() || ip.IsLoopback() || ip.IsLinkLocalUnicast()) {
		return "", fmt.Errorf("location: LAN listener must use a private address")
	}
	return net.JoinHostPort(host, strconv.Itoa(port)), nil
}
