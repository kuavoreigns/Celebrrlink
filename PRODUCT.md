# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + Vite + Three.js. Local development uses a lightweight Node HTTP backend and JSON-file persistence. A Vercel serverless API with Upstash Redis is prepared as the public-hosting target; no project has been provisioned or published.

## Users

Anyone with the shared link. Contributors can optionally include a name with their message.

## Product Purpose

Let people add holiday messages to a shared Christmas tree, where each message becomes a three-dimensional gift. Success means a guest can open the link, understand how to add a greeting, and see it join the tree.

## Positioning

A shared holiday message board that turns each greeting into a gift on a 3D Christmas tree.

## Operating Context

A host shares a link with guests. Guests open the page, write a message, optionally add a name, and submit it to the shared tree.

## Capabilities and Constraints

- The initial tree is empty.
- Each submitted message appears as a gift on the tree.
- Local messages persist through the JSON store; the prepared Vercel API uses Upstash Redis for shared persistence.
- The standalone Node server's data directory can be set with `TREE_DATA_DIR` to use a host's persistent disk.
- The Vercel endpoint applies a per-IP rate limit and basic request checks, but has no accounts or moderation queue.
- Deployment is not published; Vercel and Upstash require project access and environment setup.
- The initial delivery is treated as a functional web MVP.

## Evidence on Hand

No product-specific brand assets, copy, or existing content were provided. Do not invent endorsements, usage claims, or hosted-service details.

## Brand Commitments

The user chose the conventional holiday message-board direction over the experimental visual direction. Use familiar, polished holiday-board patterns; no specific competitor or reference brand was named.

## Product Principles

- Make it immediately clear how to leave a greeting.
- Make every message feel like a gift placed on a shared tree.
- Keep joining the tree easy for a guest arriving from a link.
