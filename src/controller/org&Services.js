const Sequelize = require("sequelize");
const {tblOrgServices} = require("../models/index"); // Adjust path as needed
const {Exc,throwError} = require("../validation/validation"); 

// Create Organization Service
const createOrgService = Exc(async (req, res) => {
    const { Title, Type, states_data } = req.body;
    
    const requiredFields = ["Title", "Type"];
    for (const field of requiredFields) {
        if (!req.body[field] || req.body[field].trim() === '') {
            throwError(`${field} is mandatory`, 400);
        }
    }

    // Validate Type enum values
    const validTypes = ["MILK PRODUCER ORGANISATION", "ANIMAL PRODUCTIVITY SERVICES"];
    if (!validTypes.includes(Type)) {
        throwError(`Type must be one of: ${validTypes.join(", ")}`, 400);
    }

    // Validate states_data structure if provided
    if (states_data && Array.isArray(states_data)) {
        for (const state of states_data) {
            if (!state.name || state.name.trim() === '') {
                throwError("Each state object must have a 'name' field", 400);
            }
            if (state.links && Array.isArray(state.links)) {
                for (const link of state.links) {
                    if (!link.title || link.title.trim() === '' || !link.url || link.url.trim() === '') {
                        throwError("Each link must have both 'title' and 'url' fields", 400);
                    }
                }
            }
        }
    }

    const data = await tblOrgServices.create({
        Title: Title.trim(),
        Type: Type.trim(),
        states_data: states_data || null,
    });

    return {
        custom: true,
        status: 201,
        message: "Organization service created successfully.",
        data
    };
});

// Get All Organization Services with Type filter
const getAllOrgServices = Exc(async (req, res) => {
    const { Type } = req.query;
    
    let whereClause = {};
    
    // Add Type filter if provided
    if (Type) {
        const validTypes = ["MILK PRODUCER ORGANISATION", "ANIMAL PRODUCTIVITY SERVICES"];
        if (!validTypes.includes(Type.toUpperCase())) {
            throwError(`Type must be one of: ${validTypes.join(", ")}`, 400);
        }
        whereClause.Type = Type.toUpperCase();
    }

    const data = await tblOrgServices.findAll({
        where: whereClause,
        order: [['createdAt', 'DESC']] // Order by creation date, newest first
    });

    return {
        custom: true,
        status: 200,
        message: "Organization services retrieved successfully.",
        data,
        count: data.length
    };
});

// Get Single Organization Service by ID
const getOrgServiceById = Exc(async (req, res) => {
    const { id } = req.params;

    if (!id || isNaN(id)) {
        throwError("Valid ID is required", 400);
    }

    const data = await tblOrgServices.findByPk(id);

    if (!data) {
        throwError("Organization service not found", 404);
    }

    return {
        custom: true,
        status: 200,
        message: "Organization service retrieved successfully.",
        data
    };
});

// Update Organization Service
const updateOrgService = Exc(async (req, res) => {
    const { id } = req.params;
    const { Title, Type, states_data } = req.body;

    if (!id || isNaN(id)) {
        throwError("Valid ID is required", 400);
    }

    const orgService = await tblOrgServices.findByPk(id);
    if (!orgService) {
        throwError("Organization service not found", 404);
    }

    // Validate Type if provided
    if (Type) {
        const validTypes = ["MILK PRODUCER ORGANISATION", "ANIMAL PRODUCTIVITY SERVICES"];
        if (!validTypes.includes(Type.toUpperCase())) {
            throwError(`Type must be one of: ${validTypes.join(", ")}`, 400);
        }
    }

    // Validate states_data structure if provided
    if (states_data !== undefined) {
        if (states_data === null) {
            // Allow null values
        } else if (Array.isArray(states_data)) {
            for (const state of states_data) {
                if (!state.name || state.name.trim() === '') {
                    throwError("Each state object must have a 'name' field", 400);
                }
                if (state.links && Array.isArray(state.links)) {
                    for (const link of state.links) {
                        if (!link.title || link.title.trim() === '' || !link.url || link.url.trim() === '') {
                            throwError("Each link must have both 'title' and 'url' fields", 400);
                        }
                    }
                }
            }
        } else {
            throwError("states_data must be an array or null", 400);
        }
    }

    const updateData = {};
    if (Title !== undefined) updateData.Title = Title.trim();
    if (Type !== undefined) updateData.Type = Type.trim();
    if (states_data !== undefined) updateData.states_data = states_data;

    // Check if there's actually data to update
    if (Object.keys(updateData).length === 0) {
        throwError("No valid fields provided for update", 400);
    }

    const [affectedRows] = await tblOrgServices.update(updateData, {
        where: { id }
    });

    if (affectedRows === 0) {
        // This might happen if the data is exactly the same as before
        console.log("No rows affected - data might be identical");
    }

    const updatedData = await tblOrgServices.findByPk(id);

    return {
        custom: true,
        status: 200,
        message: "Organization service updated successfully.",
        data: updatedData
    };
});

// Delete Organization Service
const deleteOrgService = Exc(async (req, res) => {
    const { id } = req.params;

    if (!id || isNaN(id)) {
        throwError("Valid ID is required", 400);
    }

    const orgService = await tblOrgServices.findByPk(id);
    if (!orgService) {
        throwError("Organization service not found", 404);
    }

    const deletedRows = await tblOrgServices.destroy({
        where: { id }
    });

    if (deletedRows === 0) {
        throwError("Failed to delete organization service", 500);
    }

    return {
        custom: true,
        status: 200,
        message: "Organization service deleted successfully."
    };
});

module.exports = {
    createOrgService,
    getAllOrgServices,
    getOrgServiceById,
    updateOrgService,
    deleteOrgService
};