# levireg-console

Admin dashboard for the personal website. A browser app that Users sign in to and that talks to levireg-core. Shares levireg-core's vocabulary (User, Approved User, Pending User, Role, Superadmin, Member, Category, Wallet, Opening balance, Wallet balance, Transaction, Direction, Income, Expense, Transaction date, Monthly summary, Content, Hero, Work experience, Education, Project, Milestone, Journey, Period, Publish, Unpublished changes); terms below are the ones this app adds or sharpens.

## Language

**Session**:
A User's proof of having signed in, issued by levireg-core and identified by an opaque token. Ends on sign out, on expiry, or when levireg-core revokes it.
_Avoid_: login, auth, logged-in state

**Sign in**:
An Approved User exchanging username and password for a new Session.
_Avoid_: login, log in, authenticate

**Sign out**:
Ending the current Session on purpose.
_Avoid_: logout, log out

**Signed in**:
The console's state while it holds a Session levireg-core still accepts. Anything else is **signed out**.
_Avoid_: logged in, authenticated

**Write outcome**:
What the console tells and shows a User after a change they asked levireg-core to make (add, edit, delete, approve, reject) succeeds or fails: confirmation, a refreshed view, a problem tied to one field, or a failure they can try again.
_Avoid_: mutation result, save response, error handling

**Category share**:
The part of a Monthly summary's Income or Expense total that comes from one Category, shown as a percent.
_Avoid_: allocation, portion

**Salary Planner**:
A tool for splitting one salary into Allocations. Not part of Budget and records no Transactions.

**Allocation**:
One row of a plan, a name plus either a fixed rupiah amount or a percent of the salary.
_Avoid_: budget, category

**Remaining**:
Salary minus the total of all Allocations. When negative, the plan is **over-allocated**.

**Total balance**:
The sum of the Wallet balances of all of one User's Wallets. May be negative.
_Avoid_: net worth, saldo total, total funds
