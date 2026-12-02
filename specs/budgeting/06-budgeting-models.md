# Budgeting Models

We have multiple budgeting models and how we calculate how much we charge per project. One project may have a mix of budgeting models with different models applied to different members. 

## 1. Parameters

Each budgeting model has similar set of parameters:

1. Monthly salary of the member - total number in USD
2. Monthly hourly rate of the member - calculated field based on the number of working hours per month from the [Settings](05-settings.md)
3. Vacations monthly savings - calculated number as percent of the salary from [Settings](05-settings.md)
4. Per member expenses - taken from [Settings](05-settings.md) from Average Per Employee Expense
5. AI budget - taken from [Settings](05-settings.md) from AI Budget Per Billable Member
6. Hourly Profitability - manually set for each model
7. Monthly Profitability - calculated field as number of working hours per month from the [Settings](05-settings.md) multiplied by the Hourly Profitability
7. Vacations Profitability Savings - calculated number as percent of the Monthly Profitability from Vacations monthly savings [Settings](05-settings.md)
8. Hourly Management Expense - manually set for each model
9. Monthly Management Expense - calculated field as number of working hours per month from the [Settings](05-settings.md) multiplied by the Hourly Management Expense
10. Vacations Management Expense Savings - calculated number as percent of the Monthly Management Expense from Vacations monthly savings [Settings](05-settings.md)

