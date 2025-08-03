using IISRequestTracker.Hubs;
using IISRequestTracker.Models;
using TableDependency.SqlClient;
using System.Threading.Tasks;

namespace IISRequestTracker.SubscribeTableDependencies
{
    public class SubscribeHttpRequestLogTableDependency : ISubscribeTableDependency
    {
        private SqlTableDependency<HttpRequestLog> _tableDependency;
        private readonly DashboardHub _dashboardHub;
        private readonly ILogger<SubscribeHttpRequestLogTableDependency> _logger;

        public SubscribeHttpRequestLogTableDependency(DashboardHub dashboardHub, ILogger<SubscribeHttpRequestLogTableDependency> logger)
        {
            _dashboardHub = dashboardHub;
            _logger = logger;
        }

        public void SubscribeTableDependency(string connectionString)
        {
            try
            {
                _tableDependency = new SqlTableDependency<HttpRequestLog>(
                    connectionString,
                    tableName: "HttpRequestLogs",
                    schemaName: "dbo",
                    executeUserPermissionCheck: false);

                _tableDependency.OnChanged += async (sender, e) =>
                {
                    await TableDependency_OnChanged(sender, e);
                };
                _tableDependency.OnError += TableDependency_OnError;
                _tableDependency.Start();

                _logger.LogInformation("SQL Table Dependency for HttpRequestLog started successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error starting SQL Table Dependency for HttpRequestLog");
                throw;
            }
        }

        private async Task TableDependency_OnChanged(object sender, TableDependency.SqlClient.Base.EventArgs.RecordChangedEventArgs<HttpRequestLog> e)
        {
            if (e.ChangeType != TableDependency.SqlClient.Base.Enums.ChangeType.None)
            {
                try
                {
                    // Always send updated logs when the table changes
                    await _dashboardHub.SendRequestLogs();

                    // Only send full statistics for inserts to reduce load
                    if (e.ChangeType == TableDependency.SqlClient.Base.Enums.ChangeType.Insert)
                    {
                        await _dashboardHub.SendRequestStatistics();
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error handling table change notification");
                }
            }
        }

        private void TableDependency_OnError(object sender, TableDependency.SqlClient.Base.EventArgs.ErrorEventArgs e)
        {
            _logger.LogError(e.Error, "SQL Table Dependency error for HttpRequestLog");
        }

        public void Stop()
        {
            try
            {
                _tableDependency?.Stop();
                _tableDependency?.Dispose();
                _logger.LogInformation("SQL Table Dependency for HttpRequestLog stopped successfully");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error stopping SQL Table Dependency for HttpRequestLog");
            }
        }
    }
}