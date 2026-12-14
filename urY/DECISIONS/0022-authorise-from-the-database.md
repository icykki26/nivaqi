# 0022 — The token says who; the database says what they may do

**Status:** accepted, 2026-12-14, while closing the production gaps found after the MVP ran.

## Decision

A sign-in token carries only the tenant, company and user. On **every** request the API reads the user from the database,
refuses an inactive or missing one with 401, and takes the permissions from the user's current roles, ignoring the permission
list that was in the token when it was issued.

## Why

A token lasts eight hours. With permissions in the token, switching a user off or removing a role would not work until the
token ran out: a sacked cashier could go on selling for the rest of the shift. A pharmacy needs "off" to mean off.

## Costs

Two small queries per request. The permission list in the token is now only a convenience for the screen's first paint; the
server never trusts it.

## Rejected

- Short tokens with refresh: more moving parts, and the same wait for a role change.
- A token revocation list: a second place to keep in step with the users table.
