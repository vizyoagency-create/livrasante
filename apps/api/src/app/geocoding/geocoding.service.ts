import { Injectable, Logger } from '@nestjs/common';

/**
 * Geocoding service using the French government address API.
 * https://adresse.data.gouv.fr/api-doc/adresse
 *
 * Free, no API key required, accurate for France.
 */

const API_BASE = 'https://api-adresse.data.gouv.fr';

export interface GeocodingResult {
  lat: number;
  lng: number;
  label: string;
  score: number;
}

@Injectable()
export class GeocodingService {
  private readonly logger = new Logger(GeocodingService.name);

  /**
   * Geocode a full address string (street + postalCode + city).
   * Returns the best match or null if not found.
   */
  async geocode(
    street: string,
    postalCode: string,
    city: string,
  ): Promise<GeocodingResult | null> {
    const query = `${street}, ${postalCode} ${city}`;
    try {
      const url = new URL(`${API_BASE}/search/`);
      url.searchParams.set('q', query);
      url.searchParams.set('postcode', postalCode);
      url.searchParams.set('limit', '1');

      const response = await fetch(url.toString(), {
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        this.logger.warn(`Geocoding API returned ${response.status} for "${query}"`);
        return null;
      }

      const data = (await response.json()) as {
        features: Array<{
          geometry: { coordinates: [number, number] };
          properties: { label: string; score: number };
        }>;
      };

      if (data.features.length === 0) {
        this.logger.warn(`No geocoding result for "${query}"`);
        return null;
      }

      const feature = data.features[0];
      const [lng, lat] = feature.geometry.coordinates;
      const result: GeocodingResult = {
        lat,
        lng,
        label: feature.properties.label,
        score: feature.properties.score,
      };

      this.logger.log(
        `Geocoded "${query}" → ${result.lat}, ${result.lng} (score: ${result.score.toFixed(2)})`,
      );
      return result;
    } catch (error) {
      this.logger.warn(`Geocoding failed for "${query}": ${error}`);
      return null;
    }
  }
}
