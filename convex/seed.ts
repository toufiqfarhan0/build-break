import { mutation } from "./_generated/server";

export const loadSampleWorkspace = mutation({
  args: {},
  handler: async (ctx) => {
    const existingFolders = await ctx.db.query("folders").take(1);
    if (existingFolders.length > 0) {
      return { seeded: false, message: "Workspace already has data." };
    }

    const now = Date.now();
    const hour = 3600_000;
    const day = 24 * hour;

    const launchFolder = await ctx.db.insert("folders", {
      name: "Launch",
      icon: "rocket",
      color: "violet",
      createdAt: now - 5 * day,
    });
    const hiringFolder = await ctx.db.insert("folders", {
      name: "Hiring",
      icon: "users",
      color: "teal",
      createdAt: now - 4 * day,
    });
    const customerFolder = await ctx.db.insert("folders", {
      name: "Customer calls",
      icon: "message",
      color: "amber",
      createdAt: now - 3 * day,
    });

    // Meeting 1: Launch planning
    const m1 = await ctx.db.insert("meetings", {
      title: "Launch planning",
      folderId: launchFolder,
      source: "upload",
      status: "ready",
      durationMs: 26 * 60_000,
      language: "en",
      speakers: [
        { id: "A", label: "Kara" },
        { id: "B", label: "Ray" },
        { id: "C", label: "Lincoln" },
      ],
      startedAt: now - 2 * hour,
      updatedAt: now - 90 * 60_000,
    });

    const m1Segments = [
      {
        turnOrder: 0,
        speakerId: "A",
        text: "Let's lock the launch timeline today. The docs and live demo page are ready for final QA.",
        startMs: 12_000,
        endMs: 21_000,
      },
      {
        turnOrder: 1,
        speakerId: "B",
        text: "I tested live tab + mic streaming on Chrome and Edge. Token minting via Convex takes under 250 milliseconds.",
        startMs: 24_000,
        endMs: 36_000,
      },
      {
        turnOrder: 2,
        speakerId: "C",
        text: "Perfect. Let's publish the landing page on Tuesday and I'll post the announcement thread on Wednesday morning.",
        startMs: 41_000,
        endMs: 53_000,
      },
      {
        turnOrder: 3,
        speakerId: "A",
        text: "Agreed. Ray, can you double check speaker rename sync before we deploy to Convex?",
        startMs: 56_000,
        endMs: 65_000,
      },
      {
        turnOrder: 4,
        speakerId: "B",
        text: "Already on it. Once a speaker label updates in Convex, every utterance reflects it in real time.",
        startMs: 68_000,
        endMs: 79_000,
      },
    ];

    for (const seg of m1Segments) {
      await ctx.db.insert("transcriptSegments", {
        meetingId: m1,
        ...seg,
        isFinal: true,
      });
    }

    await ctx.db.insert("notes", {
      meetingId: m1,
      mine: "- Double-check live URL before Sunday night\n- Keep the demo video under 90 seconds\n- Confirm public repo has hackathon.md",
      summary:
        "### Launch plan\nPublish the landing page on **Tuesday**. Lincoln handles the public announcement on **Wednesday morning**.\n\n### Technical readiness\n- Live tab + mic streaming verified on Chrome and Edge with short-lived AssemblyAI tokens.\n- Speaker label edits propagate in real time through Convex.",
      actionItems: [
        {
          id: "sample-1",
          text: "Verify speaker rename sync across open tabs before deploy",
          owner: "Ray",
          done: true,
        },
        {
          id: "sample-2",
          text: "Publish the landing page and confirm live URL",
          owner: "Kara",
          done: false,
        },
        {
          id: "sample-3",
          text: "Share the public announcement thread on Wednesday",
          owner: "Lincoln",
          done: false,
        },
      ],
      summaryStatus: "ready",
      updatedAt: now - 85 * 60_000,
    });

    // Meeting 2: Customer discovery
    const m2 = await ctx.db.insert("meetings", {
      title: "Customer discovery — Northstar Studio",
      folderId: customerFolder,
      source: "live",
      status: "ready",
      durationMs: 18 * 60_000,
      language: "en",
      speakers: [
        { id: "A", label: "You" },
        { id: "B", label: "Priya" },
      ],
      startedAt: now - day - 3 * hour,
      updatedAt: now - day - 2 * hour,
    });

    const m2Segments = [
      {
        turnOrder: 0,
        speakerId: "B",
        text: "Our biggest frustration with meeting bots is clients asking why an extra bot joined the Zoom call.",
        startMs: 15_000,
        endMs: 25_000,
      },
      {
        turnOrder: 1,
        speakerId: "A",
        text: "How do you search past decisions right now?",
        startMs: 28_000,
        endMs: 32_000,
      },
      {
        turnOrder: 2,
        speakerId: "B",
        text: "Honestly we dig through scattered docs. Having Ask with direct links to the exact transcript line would save hours every week.",
        startMs: 35_000,
        endMs: 49_000,
      },
    ];

    for (const seg of m2Segments) {
      await ctx.db.insert("transcriptSegments", {
        meetingId: m2,
        ...seg,
        isFinal: true,
      });
    }

    await ctx.db.insert("notes", {
      meetingId: m2,
      mine: "- Strong signal on bot-free UX\n- Follow up with exportable Markdown notes",
      summary:
        "### Key pain points\n- Clients push back when recording bots appear in external calls.\n- Teams lose time searching scattered docs for past decisions.\n\n### Product signal\n- Source-cited Q&A across meetings was rated the highest-value workflow.",
      actionItems: [
        {
          id: "sample-4",
          text: "Send Priya a walkthrough link once Markdown export ships",
          owner: "You",
          done: false,
        },
      ],
      summaryStatus: "ready",
      updatedAt: now - day - 2 * hour,
    });

    // Meeting 3: Frontend engineer debrief
    const m3 = await ctx.db.insert("meetings", {
      title: "Senior frontend debrief",
      folderId: hiringFolder,
      source: "note",
      status: "ready",
      durationMs: 14 * 60_000,
      language: "en",
      speakers: [
        { id: "A", label: "Sam" },
        { id: "B", label: "Nadia" },
      ],
      startedAt: now - 3 * day,
      updatedAt: now - 3 * day + 20 * 60_000,
    });

    await ctx.db.insert("transcriptSegments", {
      meetingId: m3,
      turnOrder: 0,
      speakerId: "A",
      text: "Strong accessibility instincts during the pairing session — keyboard focus order and contrast were handled cleanly.",
      startMs: 10_000,
      endMs: 20_000,
      isFinal: true,
    });

    await ctx.db.insert("notes", {
      meetingId: m3,
      mine: "- Great communication\n- Move forward to final systems conversation",
      summary:
        "### Hiring recommendation\n**Move forward** to the final round. Candidate demonstrated strong accessibility and TypeScript fundamentals.",
      actionItems: [
        {
          id: "sample-5",
          text: "Schedule final systems chat for Thursday",
          owner: "Nadia",
          done: false,
        },
      ],
      summaryStatus: "ready",
      updatedAt: now - 3 * day + 20 * 60_000,
    });

    return { seeded: true, message: "Loaded 3 sample meetings." };
  },
});
