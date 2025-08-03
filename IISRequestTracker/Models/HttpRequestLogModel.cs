namespace IISRequestTracker.Models
{
    public class HttpRequestLogs
    {
        public long Id { get; set; }
        public DateTime TimestampUtc { get; set; }
        public string Method { get; set; }
        public string Url { get; set; }
        public string UserAgent { get; set; }
        public string Referer { get; set; }
        public int StatusCode { get; set; }
        public int DurationMs { get; set; }
        public string ClientIP { get; set; }
        public string HandlerType { get; set; }
        public string HostName { get; set; }
        public string ContentType { get; set; }
        public int? ContentLength { get; set; }
        public string QueryString { get; set; }
        public string Cookies { get; set; }
        public string Headers { get; set; }
        public string ServerVariables { get; set; }
    }
    public class HttpRequestLog
    {
        public long Id { get; set; }
        public DateTime TimestampUtc { get; set; }
        public string Method { get; set; }
        public string Url { get; set; }
        public string UserAgent { get; set; }
        public string Referer { get; set; }
        public int StatusCode { get; set; }
        public int DurationMs { get; set; }
        public string ClientIP { get; set; }
        public string HostName { get; set; }
    }

    public class RequestStatistics
    {
        public int TotalRequests { get; set; }
        public double AverageDuration { get; set; }
        public double ErrorRate { get; set; }
        public List<KeyValuePair<string, int>> TrafficByMethod { get; set; }
        public List<KeyValuePair<string, int>> TrafficByStatus { get; set; }
    }

    public class TimeSeriesData
    {
        public DateTime Time { get; set; }
        public int Value { get; set; }
    }

    public class UrlStatistic
    {
        public string Url { get; set; }
        public int Count { get; set; }
        public double AverageDuration { get; set; }
    }

    public class UserAgentStatistic
    {
        public string UserAgent { get; set; }
        public int Count { get; set; }
        public double Percentage { get; set; }
    }
}
