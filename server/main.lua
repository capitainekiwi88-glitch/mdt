-- ============================================
-- MDT Server - Placeholder for future server-side features
-- ============================================
-- 
-- Currently all data is stored client-side.
-- For persistent storage, integrate MySQL/oxmysql here
-- and use server events to sync data between client and server.
-- 
-- Example future implementation:
-- RegisterServerEvent('mdt:saveCitizen')
-- AddEventHandler('mdt:saveCitizen', function(citizenData)
--     -- Save to MySQL database
--     -- MySQL.Async.insert(...)
-- end)
--

print("^2[MDT]^7 Server script loaded (client-side storage active)")
