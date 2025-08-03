using Microsoft.AspNetCore.Mvc;

namespace IISRequestTracker.Controllers
{
    public class DashboardController : Controller
    {
        public IActionResult Index()
        {
            return View();
        }
    }
}
