async function checkSupabaseProjects() {
  const token = process.env.SUPABASE_ACCESS_TOKEN;
  if (!token) {
    console.error("No SUPABASE_ACCESS_TOKEN set in env.");
    return;
  }

  console.log("Checking Supabase organizations...");
  const orgsRes = await fetch("https://api.supabase.com/v1/organizations", {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (orgsRes.ok) {
    console.log("Organizations:", await orgsRes.json());
  } else {
    console.error("Failed to fetch organizations:", orgsRes.status, await orgsRes.text());
  }

  console.log("\nChecking Supabase projects...");
  const projectsRes = await fetch("https://api.supabase.com/v1/projects", {
    headers: { "Authorization": `Bearer ${token}` }
  });
  if (projectsRes.ok) {
    console.log("Projects:", await projectsRes.json());
  } else {
    console.error("Failed to fetch projects:", projectsRes.status, await projectsRes.text());
  }
}

checkSupabaseProjects().catch(console.error);
