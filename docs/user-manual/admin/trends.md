# Trends: support bundle

| | |
|---|---|
| **View** | [Trends](../components/trends.md) |

## Support bundle

The **Support bundle** card at the bottom of the Trends page downloads one file for FDX support with:

- the data and events of the chosen range, as CSV;
- a copy of the trend recorder database;
- the HS logs since its last start;
- the HS configuration and versions.

![Support bundle card](../images/trends-support.png)

| Field | Description |
|-------|-------------|
| **Range** | **On screen** (the range of the chart) or **Everything recorded**, since the oldest stored point. |
| **HS admin password** | The admin password of the HS. Required. |
| **Download bundle** | Builds the file. The browser downloads it when it is ready, which can take a minute with a large database. |

With a wrong password the card shows the refusal and nothing is downloaded. The card is shown even
when the page cannot draw the data, since that is when support needs it most.

**Detail for support**, on the Temperatures card, is open to every user: see
[Trends > Temperatures](../components/trends.md#temperatures).
