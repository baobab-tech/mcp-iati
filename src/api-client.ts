/**
 * IATI Datastore API Client
 */

import type { CollectionType, IATIQueryParams, IATIResponse } from './types.js';

export class IATIApiClient {
  private readonly baseUrl = 'https://api.iatistandard.org/datastore';
  private readonly apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  /**
   * Build query string from parameters
   */
  private buildQueryString(params: IATIQueryParams): string {
    const searchParams = new URLSearchParams();

    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    }

    return searchParams.toString();
  }

  /**
   * Query IATI Datastore
   */
  async query(collection: CollectionType, params: IATIQueryParams): Promise<IATIResponse> {
    const queryString = this.buildQueryString(params);
    const url = `${this.baseUrl}/${collection}/select?${queryString}`;

    const response = await fetch(url, {
      headers: {
        'Ocp-Apim-Subscription-Key': this.apiKey,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `IATI API request failed: ${response.status} ${response.statusText}\n${errorText}`
      );
    }

    return response.json() as Promise<IATIResponse>;
  }

  /**
   * Get activity by IATI identifier
   */
  async getActivityByIdentifier(identifier: string): Promise<IATIResponse> {
    return this.query('activity', {
      q: `iati_identifier:"${identifier}"`,
      rows: 1,
    });
  }

  /**
   * Search activities by reporting organization
   */
  async searchByReportingOrg(orgRef: string, rows = 10): Promise<IATIResponse> {
    return this.query('activity', {
      q: `reporting_org_ref:${orgRef}`,
      rows,
      sort: 'last_updated_datetime desc',
    });
  }

  /**
   * Search activities by country
   */
  async searchByCountry(countryCode: string, rows = 10): Promise<IATIResponse> {
    return this.query('activity', {
      q: `recipient_country_code:${countryCode}`,
      rows,
      sort: 'last_updated_datetime desc',
    });
  }

  /**
   * Search activities by sector
   */
  async searchBySector(sectorCode: string, rows = 10): Promise<IATIResponse> {
    return this.query('activity', {
      q: `sector_code:${sectorCode}`,
      rows,
      sort: 'last_updated_datetime desc',
    });
  }

  /**
   * Full text search in activity descriptions and titles
   */
  async searchText(searchTerm: string, rows = 10): Promise<IATIResponse> {
    return this.query('activity', {
      q: `title_narrative:${searchTerm} OR description_narrative:${searchTerm}`,
      rows,
      sort: 'last_updated_datetime desc',
    });
  }

  /**
   * Get facets for a field
   */
  async getFacets(field: string, query = '*:*', facetLimit = 20): Promise<IATIResponse> {
    return this.query('activity', {
      q: query,
      rows: 0,
      facet: true,
      'facet.field': field,
      'facet.limit': facetLimit,
      'facet.mincount': 1,
    });
  }
}
