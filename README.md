# ai-api-testing

Automated API regression for the public [Swagger Petstore](https://petstore3.swagger.io/) API
(`https://petstore3.swagger.io/api/v3`, OpenAPI: `https://petstore3.swagger.io/api/v3/openapi.json`).

## What is inside

| Path | Description |
|---|---|
| `collections/petstore-collection.json` | Postman collection (v2.1) with the CRUD scenario |
| `results/` | Newman JSON results (not committed) |
| `reports/` | HTML reports (not committed) |

## CRUD scenario

1. **Create pet** — `POST /pet` (unique `petId` is generated in the pre-request script)
2. **Get pet** — `GET /pet/{petId}`
3. **Update pet** — `PUT /pet`
4. **Get updated pet** — `GET /pet/{petId}`
5. **Delete pet** — `DELETE /pet/{petId}` (the collection cleans up the created record)
6. **Verify deletion** — `GET /pet/{petId}` → `404`

Each request checks the documented status code; responses with a body are also checked
against the `Pet` schema from the OpenAPI spec and for data consistency.

## Run locally

```bash
npm install -g newman
newman run collections/petstore-collection.json
```

Or import the collection into Postman and run it with **Collection Runner**.

> Petstore is a shared public demo server, so its data can change at any time.
> That is why `petId` is generated for every run.
