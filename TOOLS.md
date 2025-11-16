# IATI MCP Tools

This MCP server provides tools that allow AI assistants to query IATI data using natural language. When you ask questions in plain English, the AI assistant automatically converts your requests into the appropriate tool calls with the correct parameters.

## How Natural Language Works

Instead of learning query syntax, you can simply ask questions like:

- "Show me UK government projects in Afghanistan"
- "What health projects are funded in Kenya?"
- "Find climate change activities with budgets over $1 million"
- "Get activity GB-GOV-1-12345"

The AI assistant understands your intent and translates it into structured tool calls using the IATI Datastore API, handling query syntax, field names, and parameters automatically.

## Available Tools

### 1. `query_activities`
Advanced Solr queries on IATI activities.

**Parameters:**
- `query` (required): Solr query string (e.g., `"reporting_org_ref:GB-GOV-1"`)
- `rows` (optional): Number of results (default: 10, max: 1000)
- `start` (optional): Pagination offset
- `fields` (optional): Comma-separated fields to return
- `sort` (optional): Sort order (e.g., `"last_updated_datetime desc"`)

**Example natural language:**
- "Show me recent activities by the World Bank"
- "Find projects in education sector with transactions over $500k"

### 2. `get_activity`
Get a specific IATI activity by its identifier.

**Parameters:**
- `identifier` (required): IATI activity identifier (e.g., `"GB-GOV-1-12345"`)

**Example natural language:**
- "Get activity GB-GOV-1-12345"
- "Show me details for project NL-KVK-27378529-01234"

### 3. `search_by_organization`
Search for activities by reporting organization.

**Parameters:**
- `org_ref` (required): Organization reference code (e.g., `"GB-GOV-1"`)
- `rows` (optional): Number of results (default: 10)

**Example natural language:**
- "What projects has USAID reported?"
- "Show me activities from the UK Department for International Development"

### 4. `search_by_country`
Search for activities by recipient country.

**Parameters:**
- `country_code` (required): ISO 2-letter country code (e.g., `"AF"`)
- `rows` (optional): Number of results (default: 10)

**Example natural language:**
- "What aid projects are in Afghanistan?"
- "Show me activities in Kenya"

### 5. `search_by_sector`
Search for activities by sector code.

**Parameters:**
- `sector_code` (required): DAC 5-digit sector code (e.g., `"12220"`)
- `rows` (optional): Number of results (default: 10)

**Example natural language:**
- "Find basic health projects"
- "What activities are in the education sector?"

### 6. `search_text`
Full-text search across activity titles and descriptions.

**Parameters:**
- `search_term` (required): Text to search for
- `rows` (optional): Number of results (default: 10)

**Example natural language:**
- "Find projects about climate change"
- "Search for water and sanitation activities"

### 7. `get_facets`
Get facet counts for data exploration.

**Parameters:**
- `field` (required): Field to facet on (e.g., `"reporting_org_ref"`)
- `query` (optional): Filter query (default: `"*:*"`)
- `limit` (optional): Maximum facet values (default: 20)

**Example natural language:**
- "Show me the top reporting organizations"
- "What are the most common sectors for education projects?"

## Query Syntax Reference

For advanced users working directly with `query_activities`, here are some Solr query syntax examples:

### Basic field search
```
reporting_org_ref:GB-GOV-1
```

### Wildcard search
```
title_narrative:health*
```

### Boolean operators
```
recipient_country_code:AF AND sector_code:12220
```

### Range queries
```
transaction_value:[1000000 TO *]
```

### Phrase search
```
title_narrative:"climate change"
```

## Field Names Reference

Common fields you can query:
- `reporting_org_ref` - Organization reference code
- `recipient_country_code` - ISO 2-letter country code
- `sector_code` - DAC 5-digit sector code
- `title_narrative` - Activity title
- `description_narrative` - Activity description
- `transaction_value` - Transaction amounts
- `activity_status_code` - Status (1-6)
- `last_updated_datetime` - Last update timestamp
- `participating_org_ref` - Partner organizations
- `activity_date_*` - Various date fields

For a complete list of available fields, see the [IATI Datastore API Documentation](https://developer.iatistandard.org/).

## Tips for Effective Queries

1. **Start simple**: Ask clear questions in natural language
2. **Be specific**: Include relevant details (country, organization, sector, etc.)
3. **Iterate**: Refine your queries based on initial results
4. **Explore**: Use facets to discover patterns in the data
5. **Combine**: Mix multiple criteria for precise results

The AI assistant will handle the technical details of query construction, allowing you to focus on understanding the data.

