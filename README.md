# Qcentrio Intake Gate

Small Node.js / Express work sample by Siva Dheeraj for the IT Intern opening. Qcentrio's application-development and integration work prompted a synthetic client-request intake API with explicit evidence, review states and stale-review rejection.

- Company: https://qcentrio.com/
- Role: https://www.linkedin.com/posts/lohith-kiran-67a847240_hiring-itinternship-mernstack-activity-7525592237641195520-OWUz

## Run

Node.js 20+. Run `npm install`, then `npm test` for 14 HTTP fixture checks. `npm start` binds only to localhost:8788. POST `/requests` accepts client, system, goal and evidence strings. GET `/requests/:id` reads a record. POST `/requests/:id/approve` requires its current version and a reviewer label. Unknown intake fields, missing evidence and stale versions fail closed.

## Limits

Synthetic data only. No real Qcentrio customer, endorsement, production results or prior Express employment claimed. This is an Express practice sample built for this application. Data is in memory and disappears on restart. There is no MongoDB/SQL persistence, authentication, authorization, tenant isolation or deployment. A reviewer label is not identity verification; approval does not run any integration. Do not use with private client data or expose it to the internet. Next steps would be authenticated roles, durable transactional storage, idempotent writes and concurrent-review tests before a real pilot.
