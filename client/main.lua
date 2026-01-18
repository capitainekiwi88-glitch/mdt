-- ============================================
-- MDT Client - NUI Callbacks & Data Storage
-- ============================================

local isVisible = false

-- In-memory data storage (in production, use MySQL/oxmysql via server events)
local Citizens = {}
local Vehicles = {}
local Incidents = {}
local Warrants = {}
local ActiveUnits = {}
local Users = {}
local AccessRequests = {}
local Units = {}
local UnitMembers = {}
local SharedNotes = {}
local ActivityLog = {} -- userId -> unitId mapping

-- Generate unique ID
local function GenerateId()
    -- Use GetGameTimer() instead of os.time() for client-side compatibility
    local gameTime = GetGameTimer()
    return tostring(math.floor(gameTime / 1000)) .. "-" .. math.random(1000, 9999)
end

-- Helper: Get current date/time string (client-side compatible)
local function GetDateTime()
    -- GetGameTimer() returns milliseconds since game start
    local gameTime = GetGameTimer()
    -- Convert to a simple timestamp format
    return tostring(math.floor(gameTime / 1000))
end

-- Helper: Check if table contains value
local function tableContains(table, value)
    for _, v in pairs(table) do
        if v == value then
            return true
        end
    end
    return false
end

-- Helper: Log activity
local function logActivity(userId, userName, department, action, details, targetType, targetId)
    local id = GenerateId()
    ActivityLog[id] = {
        id = id,
        userId = userId,
        userName = userName,
        department = department,
        action = action,
        details = details or "",
        timestamp = GetDateTime(),
        targetType = targetType,
        targetId = targetId
    }
end

-- ============================================
-- COMMAND & KEY MAPPING
-- ============================================

RegisterCommand('mdt', function()
    if isVisible then 
        SetNuiFocus(false, false)
        SendNUIMessage({ action = "setVisible", data = false })
        isVisible = false
    else
        SetNuiFocus(true, true)
        SendNUIMessage({ action = "setVisible", data = true })
        isVisible = true
    end
end, false)

RegisterKeyMapping('mdt', 'Ouvrir le MDT', 'keyboard', 'F10')

RegisterNUICallback('close', function(data, cb)
    SetNuiFocus(false, false)
    SendNUIMessage({ action = "setVisible", data = false })
    isVisible = false
    cb('ok')
end)

RegisterNUICallback('hideFrame', function(data, cb)
    SetNuiFocus(false, false)
    SendNUIMessage({ action = "setVisible", data = false })
    isVisible = false
    cb('ok')
end)

-- ============================================
-- AUTHENTICATION & USER MANAGEMENT
-- ============================================

RegisterNUICallback('login', function(data, cb)
    local username = data.username
    local password = data.password

    print("^2[MDT]^7 Login attempt: " .. username .. " / " .. password)

    -- Count total users for debug
    local userCount = 0
    for _ in pairs(Users) do userCount = userCount + 1 end
    print("^2[MDT]^7 Total users in system: " .. userCount)

    -- Find user
    local user = nil
    for userId, u in pairs(Users) do
        print("^2[MDT]^7 Checking user: '" .. u.username .. "' == '" .. username .. "' and password matches")
        if u.username == username and u.password == password then
            user = u
            -- Update last login
            user.lastLogin = GetDateTime()
            print("^2[MDT]^7 User found: " .. user.username .. " (" .. user.department .. ")")
            break
        end
    end

    if user then
        -- Don't send password back
        local userCopy = {}
        for k, v in pairs(user) do
            if k ~= "password" then
                userCopy[k] = v
            end
        end
        print("^2[MDT]^7 Login successful for: " .. user.username)
        cb(userCopy)
    else
        print("^2[MDT]^7 Login failed for: " .. username)
        cb(nil)
    end
end)

RegisterNUICallback('getCurrentUser', function(data, cb)
    local userId = data.userId
    local user = Users[userId]
    if user then
        local userCopy = {}
        for k, v in pairs(user) do
            if k ~= "password" then
                userCopy[k] = v
            end
        end
        cb(userCopy)
    else
        cb(nil)
    end
end)

RegisterNUICallback('requestAccess', function(data, cb)
    local request = data.request
    local id = GenerateId()
    
    local newRequest = {
        id = id,
        userId = request.userId or "",
        username = request.username,
        fullName = request.fullName,
        requestDate = GetDateTime(),
        targetDepartment = request.targetDepartment,
        reason = request.reason or "",
        status = "pending"
    }
    
    AccessRequests[id] = newRequest
    cb({success = true, id = id})
end)

RegisterNUICallback('getAccessRequests', function(data, cb)
    local results = {}
    for _, req in pairs(AccessRequests) do
        table.insert(results, req)
    end
    
    -- Sort by requestDate (newest first)
    table.sort(results, function(a, b)
        return a.requestDate > b.requestDate
    end)
    
    cb(results)
end)

RegisterNUICallback('reviewAccessRequest', function(data, cb)
    local id = data.id
    local status = data.status
    local notes = data.notes or ""
    local reviewer = data.reviewer or "Unknown"
    
    if AccessRequests[id] then
        AccessRequests[id].status = status
        AccessRequests[id].reviewedBy = reviewer
        AccessRequests[id].reviewedDate = GetDateTime()
        AccessRequests[id].reviewNotes = notes
        
        -- If approved, create user account
        if status == "approved" then
            local req = AccessRequests[id]
            local userId = GenerateId()
            
            Users[userId] = {
                id = userId,
                username = req.username,
                password = "changeme123", -- Default password
                fullName = req.fullName,
                department = req.targetDepartment,
                rank = 0,
                rankName = "Cadet",
                isSuperAdmin = false,
                canManageAccess = false,
                createdAt = GetDateTime(),
                lastLogin = nil
            }
        end
        
        cb({success = true})
    else
        cb({success = false, error = "Request not found"})
    end
end)

-- ============================================
-- DASHBOARD STATS
-- ============================================

RegisterNUICallback('getDashboardStats', function(data, cb)
    local stats = {
        activeUnits = #ActiveUnits,
        pendingCalls = 0,
        activeWarrants = 0,
        reports24h = 0
    }
    
    -- Calls are handled by external system
    
    -- Count active warrants
    for _, warrant in pairs(Warrants) do
        if warrant.status == 'active' then
            stats.activeWarrants = stats.activeWarrants + 1
        end
    end
    
    -- Count reports in last 24h
    local currentTime = GetGameTimer() / 1000  -- Convert to seconds
    local oneDayAgo = currentTime - 86400
    for _, incident in pairs(Incidents) do
        local incidentTime = tonumber(incident.createdAt) or 0
        if incidentTime >= oneDayAgo then
            stats.reports24h = stats.reports24h + 1
        end
    end
    
    cb(stats)
end)


RegisterNUICallback('getActiveWarrants', function(data, cb)
    local active = {}
    for _, warrant in pairs(Warrants) do
        if warrant.status == 'active' then
            table.insert(active, warrant)
        end
    end
    cb(active)
end)

-- ============================================
-- REPORTS SYSTEM
-- ============================================

RegisterNUICallback('getReports', function(data, cb)
    local department = data.department or "lspd"
    local reports = {}

    -- Return sample data for now (should be loaded from database)
    if department == "lspd" then
        reports = {
            {
                id = "report-001",
                type = "arrest",
                title = "Arrestation pour vol de véhicule",
                arrestDate = "2024-01-15",
                location = "Downtown LS",
                arrestingOfficer = "Officer Smith",
                arrestingOfficerId = "officer1",
                charges = {"Vol de véhicule", "Conduite sans permis"},
                bailAmount = 5000,
                status = "active",
                linkedEntities = {},
                evidence = {},
                department = "lspd",
                createdAt = GetDateTime(),
                updatedAt = GetDateTime()
            }
        }
    end

    cb(reports)
end)

RegisterNUICallback('createArrestReport', function(data, cb)
    local report = data.report
    -- Generate ID
    report.id = GenerateId()
    -- Add to storage (in production, save to database)
    -- For now, just acknowledge
    cb({success = true, id = report.id})
end)

RegisterNUICallback('createIncidentReport', function(data, cb)
    local report = data.report
    report.id = GenerateId()
    cb({success = true, id = report.id})
end)

RegisterNUICallback('createComplaintReport', function(data, cb)
    local report = data.report
    report.id = GenerateId()
    cb({success = true, id = report.id})
end)

RegisterNUICallback('createCaseFile', function(data, cb)
    local report = data.report
    report.id = GenerateId()
    cb({success = true, id = report.id})
end)

RegisterNUICallback('createMedicalReport', function(data, cb)
    local report = data.report
    report.id = GenerateId()
    cb({success = true, id = report.id})
end)

RegisterNUICallback('createAdministrativeReport', function(data, cb)
    local report = data.report
    report.id = GenerateId()
    cb({success = true, id = report.id})
end)

RegisterNUICallback('getInvestigationCases', function(data, cb)
    local department = data.department or "lspd"
    local cases = {}

    -- Sample case
    if department == "lspd" then
        cases = {
            {
                id = "case-001",
                title = "Enquête sur le trafic de drogue",
                description = "Investigation sur un réseau de trafic dans le sud de LS",
                department = "lspd",
                leadInvestigator = "Detective Johnson",
                status = "open",
                priority = "high",
                tags = {"drogue", "trafic", "sud"},
                sharedWith = {},
                linkedEntities = {},
                evidence = {},
                notes = {},
                linkedReports = {},
                createdAt = GetDateTime(),
                updatedAt = GetDateTime()
            }
        }
    end

    cb(cases)
end)

RegisterNUICallback('createInvestigationCase', function(data, cb)
    local case = data.case
    case.id = GenerateId()
    cb({success = true, id = case.id})
end)

RegisterNUICallback('updateInvestigationCase', function(data, cb)
    -- Update case logic here
    cb({success = true})
end)

RegisterNUICallback('getCriminalRecords', function(data, cb)
    local department = data.department or "lspd"
    local records = {}

    -- Sample records
    records = {
        {
            citizenId = "citizen1",
            status = "clean",
            notes = "Citoyen modèle",
            licenses = { driver = true, weapon = false, helicopter = false, airplane = false },
            linkedReports = {},
            linkedCases = {},
            wantedLevel = 0,
            lastUpdated = GetDateTime()
        }
    }

    cb(records)
end)

RegisterNUICallback('createCriminalRecord', function(data, cb)
    local record = data.record
    cb({success = true})
end)

RegisterNUICallback('updateCriminalRecord', function(data, cb)
    local record = data.record
    cb({success = true})
end)

-- Get all citizens for linking in reports
RegisterNUICallback('getCitizens', function(data, cb)
    local citizensList = {}
    for id, citizen in pairs(Citizens) do
        table.insert(citizensList, citizen)
    end
    cb(citizensList)
end)

-- Get all vehicles for linking in reports
RegisterNUICallback('getVehicles', function(data, cb)
    local vehiclesList = {}
    for id, vehicle in pairs(Vehicles) do
        table.insert(vehiclesList, vehicle)
    end
    cb(vehiclesList)
end)

-- Get all weapons for linking in reports
RegisterNUICallback('getWeapons', function(data, cb)
    -- Sample weapons data (should be loaded from database)
    local weaponsList = {
        {
            id = "weapon-001",
            serialNumber = "ABC123",
            type = "pistol",
            model = "Glock 17",
            ownerId = "citizen1",
            ownerName = "John Doe",
            registered = true,
            stolen = false,
            lastSeenLocation = "Downtown",
            notes = "Arme enregistrée",
            createdAt = GetDateTime(),
            updatedAt = GetDateTime()
        }
    }
    cb(weaponsList)
end)

-- ============================================
-- CITIZENS / PROFILES
-- ============================================

RegisterNUICallback('searchCitizens', function(data, cb)
    local query = string.lower(data.query or "")
    local results = {}

    if query == "" then
        cb({})
        return
    end

    for _, citizen in pairs(Citizens) do
        local firstName = string.lower(citizen.firstName or "")
        local lastName = string.lower(citizen.lastName or "")
        local phone = citizen.phone or ""
        local fullName = firstName .. " " .. lastName

        if string.find(firstName, query) or
           string.find(lastName, query) or
           string.find(fullName, query) or
           string.find(phone, query) then
            table.insert(results, citizen)
        end
    end

    -- Log activity (simplified for now)
    -- TODO: Add proper user context logging

    cb(results)
end)

RegisterNUICallback('getCitizen', function(data, cb)
    local citizenId = data.id
    local citizen = Citizens[citizenId]
    
    if citizen then
        -- Attach related warrants
        local citizenWarrants = {}
        for _, warrant in pairs(Warrants) do
            if warrant.citizenId == citizenId and warrant.status == 'active' then
                table.insert(citizenWarrants, warrant)
            end
        end
        citizen.warrants = citizenWarrants
        cb(citizen)
    else
        cb({})
    end
end)

RegisterNUICallback('createCitizen', function(data, cb)
    local citizen = data.citizen
    local id = GenerateId()
    
    local newCitizen = {
        id = id,
        firstName = citizen.firstName,
        lastName = citizen.lastName,
        dateOfBirth = citizen.dateOfBirth or "",
        phone = citizen.phone or "",
        license = citizen.license or "",
        address = citizen.address or "",
        notes = citizen.notes or "",
        charges = {},
        warrants = {},
        createdAt = GetDateTime(),
        updatedAt = GetDateTime()
    }
    
    Citizens[id] = newCitizen
    cb({success = true, id = id})
end)

RegisterNUICallback('updateCitizen', function(data, cb)
    local citizen = data.citizen
    local id = citizen.id
    
    if Citizens[id] then
        Citizens[id].firstName = citizen.firstName
        Citizens[id].lastName = citizen.lastName
        Citizens[id].dateOfBirth = citizen.dateOfBirth
        Citizens[id].phone = citizen.phone
        Citizens[id].license = citizen.license
        Citizens[id].address = citizen.address
        Citizens[id].notes = citizen.notes
        Citizens[id].updatedAt = GetDateTime()
        
        cb({success = true})
    else
        cb({success = false, error = "Citizen not found"})
    end
end)

RegisterNUICallback('addCharge', function(data, cb)
    local charge = data.charge
    local citizenId = charge.citizenId
    
    if Citizens[citizenId] then
        if not Citizens[citizenId].charges then
            Citizens[citizenId].charges = {}
        end
        
        local newCharge = {
            id = GenerateId(),
            citizenId = citizenId,
            description = charge.description,
            code = charge.code or "",
            fine = charge.fine,
            jailTime = charge.jailTime,
            date = GetDateTime(),
            officer = charge.officer or "Unknown"
        }
        
        table.insert(Citizens[citizenId].charges, newCharge)
        Citizens[citizenId].updatedAt = GetDateTime()
        
        cb({success = true, charge = newCharge})
    else
        cb({success = false, error = "Citizen not found"})
    end
end)

-- ============================================
-- VEHICLES
-- ============================================

RegisterNUICallback('searchVehicles', function(data, cb)
    local query = string.lower(data.query or "")
    local results = {}
    
    if query == "" then
        cb({})
        return
    end
    
    for _, vehicle in pairs(Vehicles) do
        local plate = string.lower(vehicle.plate or "")
        local model = string.lower(vehicle.model or "")
        local ownerName = string.lower(vehicle.ownerName or "")
        
        if string.find(plate, query) or 
           string.find(model, query) or
           string.find(ownerName, query) then
            table.insert(results, vehicle)
        end
    end
    
    cb(results)
end)

RegisterNUICallback('getVehicle', function(data, cb)
    local vehicleId = data.id
    local vehicle = Vehicles[vehicleId]
    
    if vehicle then
        cb(vehicle)
    else
        cb({})
    end
end)

RegisterNUICallback('createVehicle', function(data, cb)
    local vehicle = data.vehicle
    local id = GenerateId()
    
    local newVehicle = {
        id = id,
        plate = vehicle.plate,
        model = vehicle.model,
        make = vehicle.make or "",
        color = vehicle.color or "",
        vin = vehicle.vin or "",
        ownerId = vehicle.ownerId or "",
        ownerName = vehicle.ownerName or "",
        registered = vehicle.registered ~= false,
        insured = vehicle.insured or false,
        stolen = vehicle.stolen or false,
        notes = vehicle.notes or "",
        createdAt = GetDateTime()
    }
    
    Vehicles[id] = newVehicle
    cb({success = true, id = id})
end)

RegisterNUICallback('updateVehicle', function(data, cb)
    local vehicle = data.vehicle
    local id = vehicle.id
    
    if Vehicles[id] then
        Vehicles[id].plate = vehicle.plate
        Vehicles[id].model = vehicle.model
        Vehicles[id].make = vehicle.make
        Vehicles[id].color = vehicle.color
        Vehicles[id].vin = vehicle.vin
        Vehicles[id].ownerId = vehicle.ownerId
        Vehicles[id].ownerName = vehicle.ownerName
        Vehicles[id].registered = vehicle.registered
        Vehicles[id].insured = vehicle.insured
        Vehicles[id].stolen = vehicle.stolen
        Vehicles[id].notes = vehicle.notes
        
        cb({success = true})
    else
        cb({success = false, error = "Vehicle not found"})
    end
end)

-- ============================================
-- INCIDENTS / REPORTS
-- ============================================

RegisterNUICallback('getIncidents', function(data, cb)
    local results = {}
    for _, incident in pairs(Incidents) do
        table.insert(results, incident)
    end
    
    -- Sort by createdAt (newest first)
    table.sort(results, function(a, b)
        return a.createdAt > b.createdAt
    end)
    
    cb(results)
end)

RegisterNUICallback('getIncident', function(data, cb)
    local incidentId = data.id
    local incident = Incidents[incidentId]
    
    if incident then
        cb(incident)
    else
        cb({})
    end
end)

RegisterNUICallback('createIncident', function(data, cb)
    local incident = data.incident
    local id = GenerateId()
    
    local newIncident = {
        id = id,
        type = incident.type or "10-99",
        code = incident.code or "",
        title = incident.title,
        description = incident.description or "",
        location = incident.location or "",
        officer = incident.officer or "Unknown",
        officerId = incident.officerId or "",
        status = incident.status or "active",
        priority = incident.priority or "medium",
        involvedCitizens = incident.involvedCitizens or {},
        involvedVehicles = incident.involvedVehicles or {},
        createdAt = GetDateTime(),
        updatedAt = GetDateTime()
    }
    
    Incidents[id] = newIncident

    -- Log activity
    logActivity(incident.officerId, incident.officer, incident.officerDepartment or department,
                "Création d'un rapport d'incident", incident.title, "incident", id)

    cb({success = true, id = id})
end)

RegisterNUICallback('updateIncident', function(data, cb)
    local incident = data.incident
    local id = incident.id
    
    if Incidents[id] then
        Incidents[id].type = incident.type
        Incidents[id].code = incident.code
        Incidents[id].title = incident.title
        Incidents[id].description = incident.description
        Incidents[id].location = incident.location
        Incidents[id].status = incident.status
        Incidents[id].priority = incident.priority
        Incidents[id].involvedCitizens = incident.involvedCitizens
        Incidents[id].involvedVehicles = incident.involvedVehicles
        Incidents[id].updatedAt = GetDateTime()
        
        if incident.status == "resolved" or incident.status == "closed" then
            Incidents[id].resolvedAt = GetDateTime()
        end
        
        cb({success = true})
    else
        cb({success = false, error = "Incident not found"})
    end
end)

RegisterNUICallback('deleteIncident', function(data, cb)
    local id = data.id
    if Incidents[id] then
        Incidents[id] = nil
        cb({success = true})
    else
        cb({success = false, error = "Incident not found"})
    end
end)

-- ============================================
-- WARRANTS
-- ============================================

RegisterNUICallback('getWarrants', function(data, cb)
    local results = {}
    for _, warrant in pairs(Warrants) do
        table.insert(results, warrant)
    end
    
    -- Sort by issuedDate (newest first)
    table.sort(results, function(a, b)
        return a.issuedDate > b.issuedDate
    end)
    
    cb(results)
end)

RegisterNUICallback('getWarrant', function(data, cb)
    local warrantId = data.id
    local warrant = Warrants[warrantId]
    
    if warrant then
        cb(warrant)
    else
        cb({})
    end
end)

RegisterNUICallback('createWarrant', function(data, cb)
    local warrant = data.warrant
    local id = GenerateId()
    
    local newWarrant = {
        id = id,
        citizenId = warrant.citizenId,
        citizenName = warrant.citizenName,
        reason = warrant.reason,
        issuedBy = warrant.issuedBy or "Unknown",
        issuedDate = GetDateTime(),
        status = warrant.status or "active",
        priority = warrant.priority or "medium",
        notes = warrant.notes or ""
    }
    
    Warrants[id] = newWarrant

    -- Log activity
    logActivity(warrant.issuedById or userId, warrant.issuedBy, department,
                "Création d'un mandat", warrant.reason, "warrant", id)

    cb({success = true, id = id})
end)

RegisterNUICallback('updateWarrant', function(data, cb)
    local warrant = data.warrant
    local id = warrant.id
    
    if Warrants[id] then
        Warrants[id].reason = warrant.reason
        Warrants[id].status = warrant.status
        Warrants[id].priority = warrant.priority
        Warrants[id].notes = warrant.notes
        
        cb({success = true})
    else
        cb({success = false, error = "Warrant not found"})
    end
end)

RegisterNUICallback('deleteWarrant', function(data, cb)
    local id = data.id
    if Warrants[id] then
        Warrants[id] = nil
        cb({success = true})
    else
        cb({success = false, error = "Warrant not found"})
    end
end)

-- ============================================
-- SHARED NOTES
-- ============================================

RegisterNUICallback('getSharedNotes', function(data, cb)
    local department = data.department
    local results = {}

    for _, note in pairs(SharedNotes) do
        -- Show notes from user's department or notes shared with user's department
        if note.department == department or tableContains(note.sharedWith, department) then
            table.insert(results, note)
        end
    end

    -- Sort by creation date (newest first)
    table.sort(results, function(a, b)
        return a.createdAt > b.createdAt
    end)

    cb(results)
end)

RegisterNUICallback('createSharedNote', function(data, cb)
    local note = data.note
    local id = GenerateId()

    local newNote = {
        id = id,
        title = note.title,
        content = note.content,
        author = note.author,
        authorId = note.authorId,
        department = note.department,
        sharedWith = note.sharedWith or {},
        createdAt = GetDateTime(),
        updatedAt = GetDateTime()
    }

    SharedNotes[id] = newNote

    -- Log activity
    logActivity(note.authorId, note.author, note.department, "Création d'une note partagée", note.title, "note", id)

    cb({success = true, id = id})
end)

RegisterNUICallback('deleteSharedNote', function(data, cb)
    local noteId = data.noteId
    local note = SharedNotes[noteId]

    if note then
        SharedNotes[noteId] = nil
        cb({success = true})
    else
        cb({success = false, error = "Note not found"})
    end
end)

-- ============================================
-- ACTIVITY LOG
-- ============================================

RegisterNUICallback('getActivityLog', function(data, cb)
    local department = data.department
    local filter = data.filter
    local results = {}

    for _, activity in pairs(ActivityLog) do
        if activity.department == department and (not filter or activity.targetType == filter) then
            table.insert(results, activity)
        end
    end

    -- Sort by timestamp (newest first)
    table.sort(results, function(a, b)
        return a.timestamp > b.timestamp
    end)

    -- Limit to last 50 activities
    local limited = {}
    for i = 1, math.min(#results, 50) do
        table.insert(limited, results[i])
    end

    cb(limited)
end)

-- ============================================
-- UNIT MANAGEMENT
-- ============================================

RegisterNUICallback('getUnits', function(data, cb)
    local department = data.department
    local results = {}

    for _, unit in pairs(Units) do
        if unit.department == department then
            table.insert(results, unit)
        end
    end

    -- Sort by creation date (newest first)
    table.sort(results, function(a, b)
        return a.createdAt > b.createdAt
    end)

    cb(results)
end)

RegisterNUICallback('getAvailableOfficers', function(data, cb)
    local department = data.department
    local results = {}

    for userId, user in pairs(Users) do
        if user.department == department and not UnitMembers[userId] then
            table.insert(results, {
                userId = user.id,
                fullName = user.fullName,
                badgeNumber = user.badgeNumber,
                rank = user.rankName or "Unknown",
                status = "available", -- Mock status
                location = "Unknown", -- Mock location
                lastActivity = GetDateTime()
            })
        end
    end

    cb(results)
end)

RegisterNUICallback('createUnit', function(data, cb)
    local unit = data.unit
    local id = GenerateId()

    local newUnit = {
        id = id,
        name = unit.name,
        department = unit.department,
        members = {},
        status = unit.status or "active",
        createdAt = GetDateTime(),
        updatedAt = GetDateTime()
    }

    Units[id] = newUnit
    cb({success = true, id = id})
end)

RegisterNUICallback('deleteUnit', function(data, cb)
    local unitId = data.unitId

    if Units[unitId] then
        -- Remove all members from this unit
        for userId, assignedUnitId in pairs(UnitMembers) do
            if assignedUnitId == unitId then
                UnitMembers[userId] = nil
            end
        end

        Units[unitId] = nil
        cb({success = true})
    else
        cb({success = false, error = "Unit not found"})
    end
end)

RegisterNUICallback('addOfficerToUnit', function(data, cb)
    local officerId = data.officerId
    local unitId = data.unitId

    if Units[unitId] and Users[officerId] then
        -- Remove from previous unit if any
        local previousUnitId = UnitMembers[officerId]
        if previousUnitId and Units[previousUnitId] and Units[previousUnitId].members then
            -- Remove from previous unit's members list
            for i, member in ipairs(Units[previousUnitId].members) do
                if member.userId == officerId then
                    table.remove(Units[previousUnitId].members, i)
                    break
                end
            end
        end

        -- Remove from mapping and add to new unit
        UnitMembers[officerId] = unitId

        -- Add to unit members list
        if not Units[unitId].members then
            Units[unitId].members = {}
        end

        -- Find user info
        local user = Users[officerId]
        if user then
            local memberInfo = {
                userId = user.id,
                fullName = user.fullName,
                badgeNumber = user.badgeNumber,
                rank = user.rankName or "Unknown",
                status = "available",
                location = "Unknown",
                lastActivity = GetDateTime()
            }

            -- Check if member already exists, if not add
            local exists = false
            for _, member in ipairs(Units[unitId].members) do
                if member.userId == officerId then
                    exists = true
                    break
                end
            end

            if not exists then
                table.insert(Units[unitId].members, memberInfo)
            end
        end

        Units[unitId].updatedAt = GetDateTime()
        cb({success = true})
    else
        cb({success = false, error = "Unit or officer not found"})
    end
end)

RegisterNUICallback('removeOfficerFromUnit', function(data, cb)
    local officerId = data.officerId

    if UnitMembers[officerId] then
        local unitId = UnitMembers[officerId]

        -- Remove from unit members list
        if Units[unitId] and Units[unitId].members then
            for i, member in ipairs(Units[unitId].members) do
                if member.userId == officerId then
                    table.remove(Units[unitId].members, i)
                    break
                end
            end
        end

        -- Remove from mapping
        UnitMembers[officerId] = nil
        Units[unitId].updatedAt = GetDateTime()

        cb({success = true})
    else
        cb({success = false, error = "Officer not in unit"})
    end
end)

-- ============================================
-- INITIALIZE USERS IMMEDIATELY (for testing)
-- ============================================

-- Sample Users for testing (available immediately)
local adminUserId = "user-admin-001"
Users[adminUserId] = {
    id = adminUserId,
    username = "admin",
    password = "admin",
    fullName = "Super Admin",
    department = "admin",
    rank = 10,
    rankName = "Super Admin",
    isSuperAdmin = true,
    canManageAccess = true,
    createdAt = GetDateTime(),
    lastLogin = nil
}

local lspdUserId = "user-lspd-001"
Users[lspdUserId] = {
    id = lspdUserId,
    username = "officer1",
    password = "lspd",
    fullName = "Sgt. Anderson",
    badgeNumber = "12",
    department = "lspd",
    rank = 7,
    rankName = "Sergeant",
    isSuperAdmin = false,
    canManageAccess = true,
    createdAt = GetDateTime(),
    lastLogin = nil
}

local fibUserId = "user-fib-001"
Users[fibUserId] = {
    id = fibUserId,
    username = "agent1",
    password = "fib",
    fullName = "Agent Smith",
    badgeNumber = "FIB-42",
    department = "fib",
    rank = 8,
    rankName = "Senior Agent",
    isSuperAdmin = false,
    canManageAccess = true,
    createdAt = GetDateTime(),
    lastLogin = nil
}

print("^2[MDT]^7 Users initialized immediately:")
for userId, user in pairs(Users) do
    print("^2[MDT]^7   - " .. user.username .. "/" .. user.password .. " (" .. user.department .. ")")
end

-- ============================================
-- INITIALIZE SAMPLE DATA (for testing)
-- ============================================

CreateThread(function()
    Wait(1000)

    -- Sample Citizen
    local sampleCitizenId = "citizen-001"
    Citizens[sampleCitizenId] = {
        id = sampleCitizenId,
        firstName = "John",
        lastName = "Doe",
        dateOfBirth = "1990-01-15",
        phone = "555-0100",
        license = "DL12345",
        address = "123 Main St, Los Santos",
        notes = "",
        charges = {},
        warrants = {},
        createdAt = GetDateTime(),
        updatedAt = GetDateTime()
    }

    -- Sample Vehicle
    local sampleVehicleId = "vehicle-001"
    Vehicles[sampleVehicleId] = {
        id = sampleVehicleId,
        plate = "44ASD882",
        model = "Karin Sultan",
        make = "Karin",
        color = "Noir",
        vin = "VIN123456789",
        ownerId = sampleCitizenId,
        ownerName = "John Doe",
        registered = true,
        insured = true,
        stolen = true,
        notes = "Véhicule volé après tir sur officier",
        createdAt = GetDateTime()
    }

    -- Calls are handled by external system

    -- Sample Warrant
    local sampleWarrantId = "warrant-001"
    Warrants[sampleWarrantId] = {
        id = sampleWarrantId,
        citizenId = sampleCitizenId,
        citizenName = "John Doe",
        reason = "Fuite après tir sur officier",
        issuedBy = "Sgt. Anderson",
        issuedDate = GetDateTime(),
        status = "active",
        priority = "high",
        notes = "Considéré armé et dangereux"
    }

    print("^2[MDT]^7 Sample data initialized")
end)

-- ============================================
-- CLEANUP
-- ============================================

AddEventHandler('onResourceStop', function(resource)
    if resource == GetCurrentResourceName() then
        SetNuiFocus(false, false)
    end
end)
