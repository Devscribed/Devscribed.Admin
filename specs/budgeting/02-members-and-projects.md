# Members and Projects

This specification describes the core of the system we need to calculate our budget. It is **step 1** of the budgeting module: member and project management only.

## Scope

In scope: creating, editing, deleting and listing members and projects.

Out of scope for this step (described in [01-summary.md](01-summary.md), to be specified later): client rates and fixed prices, hours, revenue, expenses, vacation accrual, bench cost, expense allocation between members, and profitability reporting. A member's budgeting model is stored (see 1.3) but drives no calculation yet.

## Assumptions

1. **Snapshot model.** The system stores the current state only — current members, current salaries, current project assignments. There is no history, no effective dating, and no per-month records. Editing a salary overwrites the previous value.
2. **Current month only.** All figures are understood to describe the current month.
3. **Currency.** USD only. No currency field, no conversion.
4. **Local tool.** Runs on localhost. No authentication, no authorization, no deployment.

# 1. Members

Each member has the following fields.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| First Name | text | yes | |
| Last Name | text | yes | |
| Member Type | enum | yes | See 1.1 |
| Employment Type | enum | yes | See 1.2 |
| Budgeting Model | enum | no | See 1.3 |
| Monthly Salary | decimal, USD | yes | Gross monthly salary. Zero or greater, two decimal places |
| Project | reference to a project | no | At most one, see 1.4 |

## 1.1 Member Type

One of the five member kinds defined in [01-summary.md](01-summary.md):

1. **Billable** — we charge a client for their hours.
2. **Covered** — we charge for them but only to cover break even price.
3. **Unbillable** — not charged for by design; helps across many projects at once.
4. **Supporting** — helps the business run but is not directly involved in software development (accounting, legal, HR, sales, etc).
5. **Bench** — temporarily without a project, but is a billable member by nature.

Member Type is a stored field and is set explicitly when creating or editing a member. Moving a member on or off a project does not change their Member Type automatically.

## 1.2 Employment Type

One of:

1. **US Employee**
2. **US Contractor**
3. **Foreign Contractor**

This corresponds to the three tax categories listed in [01-summary.md](01-summary.md) section 2.5. In this step the field is stored and displayed only — no tax calculation is performed.

## 1.3 Budgeting Model

One of the six models defined in [01-summary.md](01-summary.md) section 3:

1. **Outsource Hourly Rate**
2. **Outsource Fixed Price**
3. **Outstaff Hourly Rate**
4. **Outstaff Fixed Price**
5. **AI Hourly Rate**
6. **AI Fixed Price**

The field makes sense only for Billable Members and should only be available for Billable Members. 

## 1.4 Project Assignment

Each member can be assigned to at most one project, or to no project at all. A member with no project simply has an empty project field.

The same assignment can be made from either side: on the member, by picking their project, or on the project, by picking its members (see 2.2). Both write the same single value, so the two views cannot disagree.

Member Type, Employment Type, Budgeting Model and project assignment are independent of one another. Any combination is allowed and saved without warning — for example, a Supporting member may hold a project, and a Bench member may have one too. The system records what is entered and does not enforce consistency between these fields.

## 1.5 Operations

1. **Add** a member with all fields above.
2. **Edit** any field of an existing member, including changing their Member Type, Employment Type, Budgeting Model, salary, and project assignment.
3. **Delete** a member. The member is removed permanently.
4. **List** all members, showing every field.

## 1.6 Unbillable Member Type

Unbillable members can be one of the next types:

1. **Management**
2. **UI/UX Design**
3. **Other**

The field makes sense only for Unbillable Members and should only be available for Unbillable Members. 

# 2. Projects

Each project has the following fields.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| Name | text | yes | Unique across projects |
| Revenue | decimal, USD | no | See 2.1 |
| Members | list of members | no | See 2.2 |

## 2.1 Revenue

Monthly revenue for the project, in USD. Zero or greater, two decimal places.

The field is optional and **empty by default** — a project with no revenue
recorded shows an empty value rather than zero, so "not known yet" stays
distinguishable from "genuinely zero". In this step the figure is stored and
displayed only; no profitability is calculated from it.

## 2.2 Members

A project's members can be picked directly on the project, as a multi-select over
every member in the system. This is the same relationship described in 1.4, seen
from the other side: assigning it here and assigning it on the member produce the
same result, and the two views always agree.

The control is a **search field**, not a list of every member: you type part of a
name and pick from the matches, and each pick becomes a removable tag. A plain
list does not stay usable once there are a hundred members to scroll through.

Because a member holds **at most one project**, selecting a member who already
belongs to another project moves them — they are removed from the old project as
part of the same save. No member ever appears on two projects. Clearing a member
from the list leaves them unassigned rather than deleting them.

Each suggestion shows, next to any member currently on a different project, which
project that is, so it is clear when a selection will move someone.

## 2.3 Operations

1. **Add** a project, optionally assigning members to it straight away.
2. **Edit** a project's name, revenue, and members.
3. **Delete** a project. Any members assigned to it become unassigned; members are never deleted along with a project.
4. **List** all projects, showing how many members each one has.
