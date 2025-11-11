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
    return req.headers['x-forwarded-for'] || 
           req.connection.remoteAddress || 
           req.socket.remoteAddress ||
           (req.connection.socket ? req.connection.socket.remoteAddress : null) ||
           '127.0.0.1';
  }
}