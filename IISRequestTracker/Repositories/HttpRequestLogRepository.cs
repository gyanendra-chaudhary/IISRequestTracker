using IISRequestTracker.Models;
using Newtonsoft.Json;
using System.Data;
using System.Data.SqlClient;

namespace IISRequestTracker.Repositories
{
    public class HttpRequestLogRepository
    {
        private readonly string _connectionString;

        public HttpRequestLogRepository(string connectionString)
        {
            if (string.IsNullOrWhiteSpace(connectionString))
                throw new ArgumentException("Connection string cannot be null or empty", nameof(connectionString));

            if (connectionString.Contains("Asynchronous Processing", StringComparison.OrdinalIgnoreCase))
                throw new ArgumentException("Connection string contains unsupported 'Asynchronous Processing' parameter", nameof(connectionString));

            _connectionString = connectionString;
        }

        // Get recent requests for a display table
        public async Task<List<HttpRequestLog>> GetRecentRequestsAsync(int count = 100)
        {
            try
            {
                var data = await GetRecentRequestsFromDbAsync(count);
                var requests = new List<HttpRequestLog>(data.Rows.Count);

                foreach (DataRow row in data.Rows)
                {
                    requests.Add(MapHttpRequestLog(row));
                }

                return requests;
            }
            catch (Exception ex)
            {
                // Log error here
                throw new Exception("Failed to get recent requests", ex);
            }
        }

        private async Task<DataTable> GetRecentRequestsFromDbAsync(int count)
        {
            var query = $@"SELECT TOP {count} 
                          Id, TimestampUtc, Method, Url, UserAgent, Referer, 
                          StatusCode, DurationMs, ClientIP, HostName 
                          FROM HttpRequestLogs 
                          ORDER BY TimestampUtc DESC";

            return await ExecuteQueryAsync(query);
        }

        // Get request statistics for dashboard widgets
        public async Task<RequestStatistics> GetRequestStatisticsAsync(DateTime? startDate = null, DateTime? endDate = null)
        {
            try
            {
                var data = await GetRequestStatisticsFromDbAsync(startDate, endDate);
                if (data.Rows.Count == 0)
                {
                    return new RequestStatistics();
                }

                var row = data.Rows[0];
                return new RequestStatistics
                {
                    TotalRequests = Convert.ToInt32(row["TotalRequests"]),
                    AverageDuration = Convert.ToDouble(row["AverageDuration"]),
                    ErrorRate = Convert.ToDouble(row["ErrorRate"]),
                    TrafficByMethod = JsonConvert.DeserializeObject<List<KeyValuePair<string, int>>>(row["TrafficByMethod"].ToString() ?? "[]"),
                    TrafficByStatus = JsonConvert.DeserializeObject<List<KeyValuePair<string, int>>>(row["TrafficByStatus"].ToString() ?? "[]")
                };
            }
            catch (Exception ex)
            {
                // Log error here
                throw new Exception("Failed to get request statistics", ex);
            }
        }

        private async Task<DataTable> GetRequestStatisticsFromDbAsync(DateTime? startDate, DateTime? endDate)
        {
            var whereClause = BuildDateRangeWhereClause(startDate, endDate);

            var query = $@"
                SELECT 
                    COUNT(*) as TotalRequests,
                    AVG(DurationMs) as AverageDuration,
                    (COUNT(CASE WHEN StatusCode >= 400 THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0)) as ErrorRate,
                    (SELECT Method, COUNT(*) as Count FROM HttpRequestLogs {whereClause} GROUP BY Method FOR JSON PATH) as TrafficByMethod,
                    (SELECT StatusCode, COUNT(*) as Count FROM HttpRequestLogs {whereClause} GROUP BY StatusCode FOR JSON PATH) as TrafficByStatus
                FROM HttpRequestLogs
                {whereClause}";

            return await ExecuteQueryAsync(query);
        }

        // Get hourly request counts for time series chart
        public async Task<List<TimeSeriesData>> GetHourlyRequestCountsAsync(DateTime? startDate = null, DateTime? endDate = null)
        {
            try
            {
                var data = await GetHourlyRequestCountsFromDbAsync(startDate, endDate);
                var dataPoints = new List<TimeSeriesData>(data.Rows.Count);

                foreach (DataRow row in data.Rows)
                {
                    dataPoints.Add(new TimeSeriesData
                    {
                        Time = Convert.ToDateTime(row["Hour"]),
                        Value = Convert.ToInt32(row["RequestCount"])
                    });
                }

                return dataPoints;
            }
            catch (Exception ex)
            {
                // Log error here
                throw new Exception("Failed to get hourly request counts", ex);
            }
        }

        private async Task<DataTable> GetHourlyRequestCountsFromDbAsync(DateTime? startDate, DateTime? endDate)
        {
            var whereClause = BuildDateRangeWhereClause(startDate, endDate);

            var query = $@"
                SELECT 
                    DATEADD(HOUR, DATEDIFF(HOUR, 0, TimestampUtc), 0) as Hour,
                    COUNT(*) as RequestCount
                FROM HttpRequestLogs
                {whereClause}
                GROUP BY DATEADD(HOUR, DATEDIFF(HOUR, 0, TimestampUtc), 0)
                ORDER BY Hour";

            return await ExecuteQueryAsync(query);
        }

        // Get top URLs by request count
        public async Task<List<UrlStatistic>> GetTopUrlsAsync(int topCount = 10, DateTime? startDate = null, DateTime? endDate = null)
        {
            try
            {
                var data = await GetTopUrlsFromDbAsync(topCount, startDate, endDate);
                var urls = new List<UrlStatistic>(data.Rows.Count);

                foreach (DataRow row in data.Rows)
                {
                    urls.Add(new UrlStatistic
                    {
                        Url = row["Url"].ToString() ?? string.Empty,
                        Count = Convert.ToInt32(row["RequestCount"]),
                        AverageDuration = Convert.ToDouble(row["AverageDuration"])
                    });
                }

                return urls;
            }
            catch (Exception ex)
            {
                // Log error here
                throw new Exception("Failed to get top URLs", ex);
            }
        }

        private async Task<DataTable> GetTopUrlsFromDbAsync(int topCount, DateTime? startDate, DateTime? endDate)
        {
            var whereClause = BuildDateRangeWhereClause(startDate, endDate);

            var query = $@"
                SELECT TOP {topCount}
                    Url,
                    COUNT(*) as RequestCount,
                    AVG(DurationMs) as AverageDuration
                FROM HttpRequestLogs
                {whereClause}
                GROUP BY Url
                ORDER BY RequestCount DESC";

            return await ExecuteQueryAsync(query);
        }

        // Get user agents statistics
        public async Task<List<UserAgentStatistic>> GetTopUserAgentsAsync(int topCount = 10, DateTime? startDate = null, DateTime? endDate = null)
        {
            try
            {
                var data = await GetTopUserAgentsFromDbAsync(topCount, startDate, endDate);
                var userAgents = new List<UserAgentStatistic>(data.Rows.Count);

                foreach (DataRow row in data.Rows)
                {
                    userAgents.Add(new UserAgentStatistic
                    {
                        UserAgent = row["UserAgent"]?.ToString() ?? "Unknown",
                        Count = Convert.ToInt32(row["RequestCount"]),
                        Percentage = Convert.ToDouble(row["Percentage"])
                    });
                }

                return userAgents;
            }
            catch (Exception ex)
            {
                // Log error here
                throw new Exception("Failed to get top user agents", ex);
            }
        }

        private async Task<DataTable> GetTopUserAgentsFromDbAsync(int topCount, DateTime? startDate, DateTime? endDate)
        {
            var whereClause = BuildDateRangeWhereClause(startDate, endDate);
            var totalCountQuery = $"(SELECT COUNT(*) FROM HttpRequestLogs {whereClause})";

            var query = $@"
                SELECT TOP {topCount}
                    UserAgent,
                    COUNT(*) as RequestCount,
                    (COUNT(*) * 100.0 / NULLIF({totalCountQuery}, 0)) as Percentage
                FROM HttpRequestLogs
                {whereClause}
                GROUP BY UserAgent
                ORDER BY RequestCount DESC";

            return await ExecuteQueryAsync(query);
        }

        // Helper method to execute queries asynchronously
        private async Task<DataTable> ExecuteQueryAsync(string query)
        {
            var dataTable = new DataTable();

            try
            {
                using (var connection = new SqlConnection(_connectionString))
                {
                    await connection.OpenAsync();
                    using (var command = new SqlCommand(query, connection))
                    {
                        using (var reader = await command.ExecuteReaderAsync())
                        {
                            dataTable.Load(reader);
                        }
                    }
                }
                return dataTable;
            }
            catch (Exception ex)
            {
                // Log error here
                throw new Exception($"Error executing query: {query}", ex);
            }
        }

        // Helper method to build date range WHERE clause
        private string BuildDateRangeWhereClause(DateTime? startDate, DateTime? endDate)
        {
            if (!startDate.HasValue && !endDate.HasValue)
                return string.Empty;

            var conditions = new List<string>();

            if (startDate.HasValue)
                conditions.Add($"TimestampUtc >= '{startDate.Value:yyyy-MM-dd HH:mm:ss}'");

            if (endDate.HasValue)
                conditions.Add($"TimestampUtc <= '{endDate.Value:yyyy-MM-dd HH:mm:ss}'");

            return conditions.Count > 0 ? "WHERE " + string.Join(" AND ", conditions) : string.Empty;
        }

        private HttpRequestLog MapHttpRequestLog(DataRow row)
        {
            return new HttpRequestLog
            {
                Id = Convert.ToInt64(row["Id"]),
                TimestampUtc = Convert.ToDateTime(row["TimestampUtc"]),
                Method = row["Method"].ToString() ?? string.Empty,
                Url = row["Url"].ToString() ?? string.Empty,
                UserAgent = row["UserAgent"]?.ToString(),
                Referer = row["Referer"]?.ToString(),
                StatusCode = Convert.ToInt32(row["StatusCode"]),
                DurationMs = Convert.ToInt32(row["DurationMs"]),
                ClientIP = row["ClientIP"]?.ToString(),
                HostName = row["HostName"]?.ToString()
            };
        }
    }
}