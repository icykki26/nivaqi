// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (C) 2026 Isha Maruff and Esan Maruff
// A static export (decision 0016): no Node server at run time. The reverse proxy serves out/ and proxies /api.
module.exports = { output: "export", trailingSlash: true };
