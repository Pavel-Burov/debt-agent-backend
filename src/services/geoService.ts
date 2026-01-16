import geoip from 'geoip-lite';

export class GeoService {
  static getCountryFromIP(ip: string): string | null {
    try {
      const geo = geoip.lookup(ip);
      return geo?.country || null;
    } catch (error) {
      console.error('Error getting country from IP:', error);
      return null;
    }
  }

  static getGeoData(ip: string): { country?: string; region?: string } | null {
    try {
      const geo = geoip.lookup(ip);
      if (!geo) return null;
      
      return {
        country: geo.country || undefined,
        region: geo.region || undefined
      };
    } catch (error) {
      console.error('Error getting geo data from IP:', error);
      return null;
    }
  }

  static getClientIP(req: any): string {
    // Приоритет 1: Cloudflare заголовок (самый надёжный)
    const cfIP = req.headers['cf-connecting-ip'];
    if (cfIP) return Array.isArray(cfIP) ? cfIP[0] : cfIP;
    
    // Приоритет 2: X-Forwarded-For (первый IP в цепочке)
    const xForwardedFor = req.headers['x-forwarded-for'];
    if (xForwardedFor) {
      const ips = Array.isArray(xForwardedFor) ? xForwardedFor[0] : xForwardedFor;
      return ips.split(',')[0].trim();
    }
    
    // Приоритет 3: req.ip (работает после trust proxy)
    if (req.ip) return req.ip;
    
    // Fallback: прямое соединение
    return req.connection?.remoteAddress || 
           req.socket?.remoteAddress ||
           '127.0.0.1';
  }
}