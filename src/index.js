import { eq } from 'drizzle-orm';
import { db, pool } from './db/db.js';
import { matches, commentary } from './db/schema.js';

async function main() {
  try {
    console.log('🏁 Starting Real-Time Sports App Demo...');

    // 1. Create a new match
    console.log('Creating a match...');
    const [newMatch] = await db
      .insert(matches)
      .values({
        sport: 'Football',
        homeTeam: 'Real Madrid',
        awayTeam: 'Barcelona',
        status: 'live',
        startTime: new Date(),
      })
      .returning();

    console.log('✅ Match created:', newMatch.homeTeam, 'vs', newMatch.awayTeam);

    // 2. Add commentary
    console.log('Adding commentary...');
    const [newCommentary] = await db
      .insert(commentary)
      .values({
        matchId: newMatch.id,
        minute: 12,
        period: '1st Half',
        eventType: 'goal',
        message: 'GOAL! Real Madrid takes the lead!',
        metadata: { scorer: 'Vinícius Júnior', assist: 'Jude Bellingham' },
        tags: ['goal', 'highlight'],
      })
      .returning();

    console.log('✅ Commentary added:', newCommentary.message);

    // 3. Update the score
    console.log('Updating score...');
    await db
      .update(matches)
      .set({ homeScore: 1 })
      .where(eq(matches.id, newMatch.id));

    // 4. Read match with commentary using Relational Query API
    console.log('Fetching match with commentaries...');
    const matchData = await db.query.matches.findFirst({
      where: eq(matches.id, newMatch.id),
      with: {
        commentaries: true,
      },
    });

    if (matchData) {
      console.log('✅ Match status:', matchData.status);
      console.log('✅ Commentaries count:', matchData.commentaries.length);
      console.log('✅ Latest event:', matchData.commentaries[0]?.message);
    }

    // Simple select example
    const currentMatch = await db.select().from(matches).where(eq(matches.id, newMatch.id));
    console.log('✅ Current Score:', currentMatch[0].homeScore, '-', currentMatch[0].awayScore);

    // 5. Cleanup (optional)
    // await db.delete(matches).where(eq(matches.id, newMatch.id));
    
    console.log('\nDemo completed successfully.');
  } catch (error) {
    console.error('❌ Error performing CRUD operations:', error);
    process.exit(1);
  } finally {
    // End the pool to close the connection
    if (pool) {
      await pool.end();
      console.log('Database pool closed.');
    }
  }
}

main();