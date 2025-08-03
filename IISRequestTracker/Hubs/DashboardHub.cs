using Microsoft.AspNetCore.SignalR;
using IISRequestTracker.Repositories;
using System.Threading.Tasks;
using System;
using System.Threading;

namespace IISRequestTracker.Hubs
{
    public class DashboardHub : Hub
    {
        private readonly HttpRequestLogRepository _httpRequestLogRepository;
        private static Timer _requestLogTimer;
        private static int _activeConnections = 0;
        private static readonly SemaphoreSlim _timerLock = new SemaphoreSlim(1, 1);

        public DashboardHub(IConfiguration configuration)
        {
            var connectionString = configuration.GetConnectionString("DefaultConnection");
            _httpRequestLogRepository = new HttpRequestLogRepository(connectionString);
        }

        public override async Task OnConnectedAsync()
        {
            Interlocked.Increment(ref _activeConnections);

            // Send initial data when client connects
            await SendRequestLogs();
            await SendRequestStatistics();

            // Start timer for real-time updates if this is the first connection
            await _timerLock.WaitAsync();
            try
            {
                if (_requestLogTimer == null)
                {
                    _requestLogTimer = new Timer(async _ =>
                    {
                        try
                        {
                            await SendRequestStatistics();
                        }
                        catch (Exception ex)
                        {
                            Console.WriteLine($"Timer error: {ex.Message}");
                        }
                    }, null, TimeSpan.FromSeconds(5), TimeSpan.FromSeconds(5));
                }
            }
            finally
            {
                _timerLock.Release();
            }

            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception exception)
        {
            Interlocked.Decrement(ref _activeConnections);

            // Clean up timer when last client disconnects
            await _timerLock.WaitAsync();
            try
            {
                if (_activeConnections == 0 && _requestLogTimer != null)
                {
                    _requestLogTimer.Dispose();
                    _requestLogTimer = null;
                }
            }
            finally
            {
                _timerLock.Release();
            }

            await base.OnDisconnectedAsync(exception);
        }

        // HTTP Request Log Events
        public async Task SendRequestLogs()
        {
            try
            {
                var recentRequests = await _httpRequestLogRepository.GetRecentRequestsAsync(50);
                await Clients.All.SendAsync("ReceivedRecentRequests", recentRequests);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error sending request logs: {ex.Message}");
            }
        }

        public async Task SendRequestStatistics()
        {
            try
            {
                // Last 5 minutes statistics
                var stats = await _httpRequestLogRepository.GetRequestStatisticsAsync(
                    DateTime.UtcNow.AddMinutes(-5),
                    DateTime.UtcNow);

                await Clients.All.SendAsync("ReceivedRequestStatistics", stats);

                // Hourly data for last 24 hours
                var hourlyData = await _httpRequestLogRepository.GetHourlyRequestCountsAsync(
                    DateTime.UtcNow.AddHours(-24),
                    DateTime.UtcNow);

                await Clients.All.SendAsync("ReceivedHourlyRequestCounts", hourlyData);

                // Top URLs
                var topUrls = await _httpRequestLogRepository.GetTopUrlsAsync(10);
                await Clients.All.SendAsync("ReceivedTopUrls", topUrls);

                // User agents
                var userAgents = await _httpRequestLogRepository.GetTopUserAgentsAsync(10);
                await Clients.All.SendAsync("ReceivedTopUserAgents", userAgents);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error sending statistics: {ex.Message}");
            }
        }

        // Client can request specific time ranges
        public async Task RequestTimeRangeStatistics(DateTime startDate, DateTime endDate)
        {
            try
            {
                var stats = await _httpRequestLogRepository.GetRequestStatisticsAsync(startDate, endDate);
                await Clients.Caller.SendAsync("ReceivedTimeRangeStatistics", stats);

                var hourlyData = await _httpRequestLogRepository.GetHourlyRequestCountsAsync(startDate, endDate);
                await Clients.Caller.SendAsync("ReceivedTimeRangeHourlyData", hourlyData);
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error sending time range statistics: {ex.Message}");
                await Clients.Caller.SendAsync("Error", $"Failed to get statistics: {ex.Message}");
            }
        }
    }
}