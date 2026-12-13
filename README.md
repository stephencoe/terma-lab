# Terma Lab

A dependency-free Web Bluetooth playground for Terma MOA Blue heating elements. Runs locally in Android Chrome over HTTPS; no backend or telemetry.

## Getting started

Open https://stephencoe.github.io/terma-lab/ in Chrome. Disconnect other BLE clients, connect to Terma Wireless, and complete the manufacturer's pairing process if prompted. A fresh authorised bond may be necessary for writes.

## Validation status

- Hardware verified in v0.1: discovery, bonding, temperature reads, mode reads, remote on/off (0x21/0x20).
- Experimental in v0.2: target writes, room mode, timer register, snapshot/diff and manual reconnection. Timer activation is not implemented.
- Temperature and timer encoding reference: [Terma Blue Line HA](https://github.com/kumalg/terma-blue-line-hass/blob/main/custom_components/terma_blue_line/protocol.py).

## Architecture

`js/protocol.js` contains pure byte codecs; `js/bluetooth.js` handles GATT transport and tracing; `js/app.js` coordinates UI and experiments. No personal device identifiers are embedded.

## Safety and privacy

Disconnecting does not switch off the heater. Keep physical controls accessible, verify state after writes, and do not use unknown commands. Logs are local until exported; review before sharing. This is an unofficial experimental tool, not a safety controller.
