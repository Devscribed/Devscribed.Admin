# Dashboard

The dashboard should show every member and their salary. It also should show all monthly expenses. And it should show every project we have and its revenue.

## 1. Members List

It should be a read-only list of all employees with their names and salaries on the left of the page. It should be divided into multiple groups: 
1. Billable Members
2. Covered Members
3. Unbillable Members
4. Supporting Members
5. Bench 

Each group should have total cost of all salaries in the group and counter of all members in that group. 

We also should have a total cost of all groups together and total number of all members together. 

Every member should have checkbox near them checked by default which means that they are part of the calculations. But we should be able to deselect them and, if we do, they are excluded from all Dashboard calculations. The checkboxes are only affect dashboard calculations and not anything else in the system. 

## 2. Expenses

It is a read-only list of all monthly expenses from the spec [Expenses](03-miscellaneous-expenses.md). It should be on the right side of the page and should have summary of all monthly expenses below. Then we should also see a total cost of all per-employee expenses - no need to show the list here, just a simple formula that multiples number of employess on total cost per employee expenses and shows the total. Then we should have the total for both types of expenses. 

Every expense should have checkbox near it checked by default which means that it is a part of the calculations. But we should be able to deselect them and, if we do, they are excluded from all Dashboard calculations. The checkboxes are only affect dashboard calculations and not anything else in the system. 

## 3. Projects

It is a read-only list of projects where each item has project name and its monthly revenue. Below we should have a summary of total revenue as a sum of every project revenue. 

Every project should have checkbox near it checked by default which means that it is a part of the calculations. But we should be able to deselect them and, if we do, they are excluded from all Dashboard calculations. The checkboxes are only affect dashboard calculations and not anything else in the system. 

## 4. Profitability

Should simply show Total Revenue - Total Salaries - Total Expenses = Profitability as a one row table with corresponding headers.  