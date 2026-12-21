# Portal Role and Permission Matrix

Date: 21 December 2026
Branch: `feat/portal-platform`

## Roles

Main club roles: `member`, `admin`, `super_admin`.
Affiliated club roles: `member`, `admin`.

## Matrix

| Capability | Anonymous | Pending Member | Active Member | Club Admin | Main Club Admin | Super Admin |
|---|---|---|---|---|---|---|
| Public website | Yes | Yes | Yes | Yes | Yes | Yes |
| Main member portal | No | No | Yes | Yes | Yes | Yes |
| Own profile read/update | No | No | Yes | Yes | Yes | Yes |
| Member directory read | No | No | Yes | Yes | Yes | Yes |
| Main published content | No | No | Yes | Yes | Yes | Yes |
| Child club portal for assigned club | No | No | No | Yes | Yes, if assigned | Yes |
| Child club content for assigned club | No | No | No | Yes | Yes, if assigned | Yes |
| Manage own club members | No | No | No | Yes | Yes, if assigned | Yes |
| Manage own club content | No | No | No | Yes | Yes, if assigned | Yes |
| Manage main club members | No | No | No | No | Yes | Yes |
| Manage main club content | No | No | No | No | Yes | Yes |
| Create affiliated club | No | No | No | No | Parent club admin only | Yes |
| Manage platform settings | No | No | No | No | No | Yes |
| Grant or revoke admin roles | No | No | No | No | No | Yes |

## Rules

- A hidden button is not authorization.
- Direct URL access is checked by the server.
- Server actions validate the signed-in user and role.
- Database RLS validates the same boundaries.
- A client-supplied club ID is never trusted without server-side authorization.
