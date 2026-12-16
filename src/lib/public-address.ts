import { BlockList, isIP } from "node:net";

/**
 * Is this address one anybody on the internet can reach? Everything else is refused: this machine, private networks,
 * cloud metadata, and the ranges kept for documentation, tests and translation (IANA's special-purpose registries).
 */
const v4 = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) v4.addSubnet(net, bits, "ipv4");

/** The only IPv6 in public use. What carries an IPv4 inside (::ffff:…, 64:ff9b::…) is outside it. */
const global6 = new BlockList();
global6.addSubnet("2000::", 3, "ipv6");
const v6 = new BlockList();
for (const [net, bits] of [["2001::", 23], ["2001:db8::", 32], ["2002::", 16], ["3fff::", 20]] as const) v6.addSubnet(net, bits, "ipv6");

export function isPublicAddress(address: string): boolean {
  const ip = address.replace(/^\[|\]$/g, "");
  switch (isIP(ip)) {
    case 4: return !v4.check(ip, "ipv4");
    case 6: return global6.check(ip, "ipv6") && !v6.check(ip, "ipv6");
    default: return false;
  }
}
