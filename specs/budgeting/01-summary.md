# Budgeting Module

Budgeting module helps to evaluate profitability of each project, salary and vacations expenses, client hourly rates and fixed price projects, monthly miscellaneous expenses, staff budget, bench expenses, and supporting personel related expenses. 

## 1. Terminology

Let's introduce some terminology that will be required for the budgeting project. 

1. Billable Members - team members that we charge for. Clients pay for their hours hourly or fixed rates. 
2. Unbillable Members - team members that we don't charge for by design. They help on many different projects at the same time and aren't attached to any specific project. Clients don't pay for their hours directly and their salaries and vacations are covered by billable members rates. 
3. Supporting Members - everyone who helps business to run but not directly involved into Software Development (accounting, legal, hr, sales, etc).
4. Bench Members - team members who are temporary without the project but originally are supposed to be billable members.

## 2. Expenses

As a service business we have a list of typical expenses that should be covered:
1. Billable Members Salaries
2. Unbillable Members Salaries
3. Supporting Members Salaries
4. Vacations: vacations savings for billable team members covered during unbillable vacation hours 
5. Taxes: US-based employee, US-based contractor, and foreign contractor taxes
6. Miscellaneous: software subscriptions, sick days, bank transfers, etc
7. AI subscriptions: could be under Miscellaneous as software subscriptions, but because of its unstable nature and high costs, it makes sense to move them into separate category
8. Office Space: close to zero, but can be added for some employees who work from the office
9. Bonuses: management and team lead bonuses for upsell and management of bigger teams

## 3. Budgeting Models

These expenses can be covered by multiple different budgeting models: hourly rates, fixed price projects, outstaffing rates, etc. Each team member has their own budgeting model. Often members who are part of the same project can be covered by different budgeting models. 

1. Outsource Hourly Rate - we charge a client per hour and this rate should cover all the other expenses including during unpaid vacation time 
2. Outsource Fixed Price - we charge a client fixed monthly rate and this rate should cover all the other expenses but the vacation time is covered by the client 
3. Outstaff Hourly Rate - we charge a client per hour and this rate should cover all the other expenses including during unpaid vacation time. But the number of expenses drops here cause the management and many other resources are covered by the client
4. Outstaff Fixed Price - we charge a client fixed monthly rate and this rate should cover all the other expenses but the vacation time is covered by the client. Also, the number of expenses drops here cause the management and many other resources are covered by the client
5. AI Hourly Rates - experimental new model for AI projects that require smaller team sizes in case there is a demand for this types of teams. We charge per hour, deliver more with less, but covering unbillable and supporting members are harder
6. AI Fixed Price - experimental new model for AI projects that require smaller team sizes in case there is a demand for this types of teams. We charge fixed price per month, deliver more with less, but covering unbillable and supporting members are harder 

## 4. Miscellaneous Expenses

We want to be able to track miscellaneous expenses. Some of them should be covered on per employee basis and baked into billable hours if we want to scale. Others are fixed expenses that don't increase when the number of members increase and can be covered from profits. 