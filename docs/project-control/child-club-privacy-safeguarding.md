# Child Club Privacy and Safeguarding Review

## Minor Safeguarding Status

**Unresolved:** Project documentation does not confirm whether Child Clubs include minors. This is recorded as an open product decision.

## Data Exposure Controls

### Member Directory
- Club member directory shows only: display name, club role, join date
- No email addresses, phone numbers, or home addresses exposed
- Directory limited to active members of the same club only
- No cross-club directory visibility

### Profile Page
- Shows user's own club membership details only
- Email shown to the member themselves (not to other members)
- No editable fields that could expose sensitive data

### Content Visibility
- Club-scoped content (club_id set) is visible only to members of that club
- Public visibility content is visible to all
- Member-only visibility content is visible to authenticated members of the club
- Unpublished/draft/archived content is not visible to non-admins

### Photographs and Media
- No child photographs are included in the initial implementation
- Media assets table supports club_id but no images are seeded
- Future photo uploads require an approved consent and visibility model

## Privacy Limitations

1. **No guardian consent model:** No mechanism for parental/guardian consent for minors
2. **No publication opt-out:** Members cannot opt out of directory listing (all active members are listed)
3. **No age verification:** No age data is collected or stored
4. **No audit log for profile views:** Member directory views are not logged

## Open Questions for Product Owner

1. Do Child Clubs include members under 18?
2. If yes, what is the guardian consent model?
3. Can members opt out of the club directory?
4. Are photographs of minors ever published?
5. What is the data retention policy for former members?

## Security Properties

- RLS enforces club isolation at the database level
- Server actions validate club membership before any operation
- Client-supplied `club_id` is never trusted
- Cross-club IDOR is prevented by RLS policies on `club_memberships`
- Service-role credentials are never exposed to browser code
