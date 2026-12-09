# When a word could mean destroying data, ask first

"Delete", "remove", "clear", "reset" and the like can mean two things: really erasing something, or only
undoing a state (taking a light off its DMX address, closing a panel, emptying a field). Don't pick the
destructive reading on your own.

- Never build something that erases saved data (universes, truss, lights, accounts, patches) without Arthur
  saying plainly what is erased. If the request does not say, ask which thing is meant.
- Where a request can be done without erasing anything, do it that way, and say what it does.
- Everything is the production database, so a wrong guess is real data lost. See also
  `delete-only-in-editor.md`: outside the editor nothing is deleted at all.
