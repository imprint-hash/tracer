# Privacy

Tracer runs on Atlassian Forge. It has no servers of its own and sends nothing to outside services.

**What it stores, in Forge storage for your site**
- A copy of each complaint's text and vehicle facts (model, build date, report date, software, mileage, source), with a short AI summary, the part and the language.
- The decision made on each signal, any reason typed, and the investigation ticket key. Not who made it.
- The two project keys you choose, and progress of the last reading.

Tracer does not store Atlassian account IDs, names or email addresses. Complaint text is free text, so it can contain personal details if someone typed them into the ticket.

**What AI sees**
Complaint text is sent to the language model that Atlassian provides through Forge, to sort it by part and summarise it.

**What it writes in Jira**
Only when someone asks: an investigation ticket, its links and owner, comments on an engineering change, and the demo tickets.

**Logs**
Tracer writes short technical logs so faults can be fixed: counts, ticket keys and error messages from Jira or the language model. It does not log complaint text on purpose, but an error message could repeat part of a request. A site admin can turn off our access to these logs in Atlassian Administration.

**Questions**
Open an issue at https://github.com/imprint-hash/tracer/issues. Please do not post customer details there.
