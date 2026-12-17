# Controlled incident exercises

Run test.bat with FastAPI running. Check api.log and incidents.log in evidence. These are injected conditions and comparison baselines on synthetic records, not field incidents.

|Incident|Observed condition and cause|Correction and regression|
|---|---|---|
|Duplicate import|An identical CSV was sent twice. A repeated submission could also repeat follow-ups.|Preview checks stored addresses and the database unique key guards concurrent inserts. The replay test saw one new lead and one task in total. A historical broken build was not run.|
|Routing|The Assign rule referenced West owner 6. The first lead inherited 6.|Versioned rule edit selected 3 and the next lead belonged to 3. Check owner and team before enabling a rule. This does not retroactively repair old records.|
|Automation|An unsupported action could not produce a task. Test forces due time three times.|The job reached Failed after three attempts. Manager retry as Tasks followed by two polls created exactly one task. The API now validates action names on save. The fixture deliberately injects an invalid provider into the isolated job after creation.|
|Forecast|Gross 781600 included lost and unqualified revenue at full value.|Stage weights reduced projection to 347130. Regression asserts Lost has probability zero and projection is below gross. Python separately checks an exact two-deal result.|
|Reporting|Repeated contact lookups required 51 queries including the initial list.|The bulk relationship query returned the same rows with one statement. Keep the equality assertion and measure again at larger scale. Log timings exclude the initial list from the loop time.|

The replay and reporting scenarios compare controls against risk or a test baseline. See [controlled browser evidence](../../incident-screenshot-index.md) and [database snapshots and audit](../../incident-browser.log). The assignment and failed job exercises use injected conditions. The forecast comparison uses the same pipeline under two calculations. The browser captured the [query comparison](../../query-comparison.json) for 50 contacts with identical output across both strategies.
