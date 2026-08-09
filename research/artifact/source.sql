WITH metrics(dataset, label, value, note) AS (
  VALUES
    ('volume_benchmarks', 'FY2024-25 collection', 14.601147, 'million donations'),
    ('volume_benchmarks', 'Expressed clinical demand', 14.610116, 'million whole-blood-equivalent units'),
    ('volume_benchmarks', 'Population need', 26.2, 'million whole-blood-equivalent units'),
    ('ownership_2024', 'Government centres', 1265, 'July 2024'),
    ('ownership_2024', 'Charitable centres', 1252, 'July 2024'),
    ('ownership_2024', 'Red Cross centres', 103, 'July 2024'),
    ('ownership_2024', 'Private centres', 1585, 'July 2024'),
    ('funding_summary', 'FY2022-23 approvals', 938.261, 'INR crore; includes blood disorders'),
    ('funding_summary', 'FY2023-24 approvals', 1293.234, 'INR crore; includes blood disorders'),
    ('funding_summary', 'FY2024-25 approvals', 1068.556, 'INR crore; includes blood disorders')
)
SELECT dataset, label, value, note
FROM metrics
ORDER BY dataset, value DESC;
