/**
 * IATI Datastore API Types
 */

export interface IATIQueryParams {
  q: string; // Query string (mandatory)
  'q.op'?: 'AND' | 'OR'; // Default operator
  df?: string; // Default field
  sow?: boolean; // Split on whitespace
  sort?: string; // Sort order
  start?: number; // Pagination offset
  rows?: number; // Number of results (max 1000)
  fq?: string; // Filter query
  fl?: string; // Field list
  timeAllowed?: number; // Time limit in milliseconds
  wt?: 'json' | 'csv' | 'xml'; // Response format
  group?: boolean; // Enable grouping
  'group.field'?: string; // Group by field
  facet?: boolean; // Enable faceting
  'facet.field'?: string; // Facet field
  'facet.prefix'?: string; // Facet prefix
  'facet.limit'?: number; // Facet limit
  'facet.mincount'?: number; // Minimum facet count
}

export interface IATIResponse {
  responseHeader: {
    zkConnected?: boolean;
    status: number;
    QTime: number;
    params: Record<string, string>;
  };
  response: {
    numFound: number;
    start: number;
    numFoundExact?: boolean;
    docs: IATIActivity[];
  };
  facet_counts?: {
    facet_fields?: Record<string, Array<string | number>>;
  };
}

export interface IATIActivity {
  iati_identifier?: string;
  reporting_org_ref?: string;
  reporting_org_narrative?: string[];
  title_narrative?: string[];
  description_narrative?: string[];
  activity_status_code?: string;
  recipient_country_code?: string[];
  recipient_region_code?: string[];
  sector_code?: string[];
  participating_org_ref?: string[];
  participating_org_narrative?: string[];
  transaction_value?: string;
  budget_value?: string;
  last_updated_datetime?: string;
  [key: string]: unknown;
}

export type CollectionType = 'activity' | 'transaction' | 'budget';
export type ResponseType = 'select' | 'iati' | 'iati_json';
