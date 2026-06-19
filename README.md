# The-Risk-First-DCA-Agent

# Risk First DCA Agent#

An autonomous, risk-aware Dollar Cost Averaging (DCA) trading agent built for TWAK competitions

The agent uses CoinMarketCap's Fear & Greed Index to dynamically size positions while enforcing strict risk management rules through multiple guardrail layers.

# Core Strategy

The strategy follows a simple principle:

Buy more when markets are fearful.

Buy less when markets are greedy.

Instead of attempting to predict market direction, the agent continuously allocates capital based on market sentiment.

# Project Structure#

risk-first-dca-agent/

apps/
  agent/
  dashboard/
packages/
  shared/
  database/
