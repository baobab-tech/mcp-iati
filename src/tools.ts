/**
 * MCP Tools for IATI Datastore
 */

import type { IATIApiClient } from './api-client.js';

export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
}

/**
 * Get all tool definitions
 */
export function getToolDefinitions(): ToolDefinition[] {
  return [
    {
      name: 'query_activities',
      description:
        'Query IATI activities using Solr query syntax. Supports full-text search, filters, and sorting. Use * for wildcard searches.',
      inputSchema: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description:
              'Solr query string (e.g., "reporting_org_ref:GB-GOV-1" or "title_narrative:health")',
          },
          rows: {
            type: 'number',
            description: 'Number of results to return (default: 10, max: 1000)',
            default: 10,
          },
          start: {
            type: 'number',
            description: 'Offset for pagination (default: 0)',
            default: 0,
          },
          fields: {
            type: 'string',
            description: 'Comma-separated list of fields to return (default: all fields)',
          },
          sort: {
            type: 'string',
            description: 'Sort order (e.g., "last_updated_datetime desc" or "iati_identifier asc")',
          },
        },
        required: ['query'],
      },
    },
    {
      name: 'get_activity',
      description: 'Get a specific IATI activity by its identifier',
      inputSchema: {
        type: 'object',
        properties: {
          identifier: {
            type: 'string',
            description: 'The IATI activity identifier (e.g., "GB-GOV-1-12345")',
          },
        },
        required: ['identifier'],
      },
    },
    {
      name: 'search_by_organization',
      description: 'Search for activities by reporting organization reference',
      inputSchema: {
        type: 'object',
        properties: {
          org_ref: {
            type: 'string',
            description: 'Organization reference code (e.g., "GB-GOV-1" for UK FCDO)',
          },
          rows: {
            type: 'number',
            description: 'Number of results to return (default: 10)',
            default: 10,
          },
        },
        required: ['org_ref'],
      },
    },
    {
      name: 'search_by_country',
      description: 'Search for activities by recipient country code',
      inputSchema: {
        type: 'object',
        properties: {
          country_code: {
            type: 'string',
            description: 'ISO 2-letter country code (e.g., "AF" for Afghanistan)',
          },
          rows: {
            type: 'number',
            description: 'Number of results to return (default: 10)',
            default: 10,
          },
        },
        required: ['country_code'],
      },
    },
    {
      name: 'search_by_sector',
      description: 'Search for activities by sector code (using DAC 5-digit sector codes)',
      inputSchema: {
        type: 'object',
        properties: {
          sector_code: {
            type: 'string',
            description: 'Sector code (e.g., "12220" for Basic health care)',
          },
          rows: {
            type: 'number',
            description: 'Number of results to return (default: 10)',
            default: 10,
          },
        },
        required: ['sector_code'],
      },
    },
    {
      name: 'search_text',
      description: 'Full-text search across activity titles and descriptions',
      inputSchema: {
        type: 'object',
        properties: {
          search_term: {
            type: 'string',
            description: 'Text to search for in titles and descriptions',
          },
          rows: {
            type: 'number',
            description: 'Number of results to return (default: 10)',
            default: 10,
          },
        },
        required: ['search_term'],
      },
    },
    {
      name: 'get_facets',
      description:
        'Get facet counts for a field (useful for discovering available values and their frequencies)',
      inputSchema: {
        type: 'object',
        properties: {
          field: {
            type: 'string',
            description:
              'Field to facet on (e.g., "reporting_org_ref", "recipient_country_code", "sector_code")',
          },
          query: {
            type: 'string',
            description: 'Optional query to filter results (default: "*:*" for all)',
            default: '*:*',
          },
          limit: {
            type: 'number',
            description: 'Maximum number of facet values to return (default: 20)',
            default: 20,
          },
        },
        required: ['field'],
      },
    },
  ];
}

/**
 * Execute a tool
 */
export async function executeTool(
  name: string,
  args: Record<string, unknown>,
  client: IATIApiClient
): Promise<string> {
  switch (name) {
    case 'query_activities': {
      const result = await client.query('activity', {
        q: args.query as string,
        rows: (args.rows as number) || 10,
        start: (args.start as number) || 0,
        fl: args.fields as string | undefined,
        sort: args.sort as string | undefined,
      });
      return JSON.stringify(result, null, 2);
    }

    case 'get_activity': {
      const result = await client.getActivityByIdentifier(args.identifier as string);
      return JSON.stringify(result, null, 2);
    }

    case 'search_by_organization': {
      const result = await client.searchByReportingOrg(
        args.org_ref as string,
        (args.rows as number) || 10
      );
      return JSON.stringify(result, null, 2);
    }

    case 'search_by_country': {
      const result = await client.searchByCountry(
        args.country_code as string,
        (args.rows as number) || 10
      );
      return JSON.stringify(result, null, 2);
    }

    case 'search_by_sector': {
      const result = await client.searchBySector(
        args.sector_code as string,
        (args.rows as number) || 10
      );
      return JSON.stringify(result, null, 2);
    }

    case 'search_text': {
      const result = await client.searchText(
        args.search_term as string,
        (args.rows as number) || 10
      );
      return JSON.stringify(result, null, 2);
    }

    case 'get_facets': {
      const result = await client.getFacets(
        args.field as string,
        (args.query as string) || '*:*',
        (args.limit as number) || 20
      );
      return JSON.stringify(result, null, 2);
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}
