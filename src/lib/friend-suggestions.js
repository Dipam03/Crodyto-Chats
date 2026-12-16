// Privacy-aware two-hop suggestions: only read friends who opted in to share
// their connections. Candidate profiles must independently opt in to discovery.
export function rankFriendsOfFriends(myUid, friendIds, friendProfiles, excludedIds = [], maxCandidates = 60) {
 const known = new Set([myUid, ...friendIds, ...excludedIds]);
 const counts = new Map();
 for (const peer of friendIds.slice(0, 60)) {
  const profile = friendProfiles[peer];
  if (profile?.discoverable !== true) continue;
  const shared = profile.publicConnections && typeof profile.publicConnections === 'object'
   ? Object.entries(profile.publicConnections).filter(([, allowed]) => allowed === true).slice(0, 60)
   : [];
  for (const [uid] of shared) {
   if (!uid || known.has(uid)) continue;
   counts.set(uid, (counts.get(uid) || 0) + 1);
  }
 }
 return [...counts].map(([uid, mutualCount]) => ({uid, mutualCount}))
  .sort((a, b) => b.mutualCount - a.mutualCount || a.uid.localeCompare(b.uid))
  .slice(0, maxCandidates);
}
