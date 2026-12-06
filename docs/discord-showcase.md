# Discord bot showcase

The companion Discord workflow accepts a member's deliberate `ORION` paste. It can show a private preview so the member can review the target, wave count, possible rewards, and lithium claim cost. Choosing **Publish** creates a standalone mission thread and posts the card. The thread gives members a place to coordinate joining manually.

A subscriber role can receive one mention when a member publishes. This is an application notification for the new Discord post. The integration has no OGame session and does not monitor mission events, trigger game actions or send arrival alerts. Valid source pastes are removed only after the thread and card are verified. A failed verification leaves the source in place. Optional intake moderation is scoped to one configured channel.

Here is a synthetic export suitable for illustrating the format.

~~~text
ORION
{"mission":{"name":"Training Convoy","coordinates":"9:999:15","level":400,"mode":"PVE","claimCostLithium":1500000,"rewards":{"metal":20000000}},"waves":[{"wave":1},{"wave":2},{"wave":3}]}
~~~

The example contains no wave arrival times. The formatter marks those times as unknown. The companion bot is tracked and tested separately from this extension. The full data flow is documented for Origin review, including visibility of the initial paste, the private preview, the published card, optional moderation, and the subscriber mention.

For a researched mission, the extension may include `arrivalGameTime` and `shipCount` on an observed wave. The companion formatter labels these literal times as game time. An export can contain some numbered waves with details and others with their schedule still unknown.
