const { tblHomeStats, Sequelize } = require("../models");
const { Exc, throwError } = require("../validation/validation");

// Create Home Statistics
const createHomeStats = Exc(async (req, res) => {
    const { states_covered, district_served, villages_reached, associated_farmers } = req.body;
    
    const requiredFields = ["states_covered", "district_served", "villages_reached", "associated_farmers"];
    for (const field of requiredFields) {
        if (!req.body[field] || req.body[field].trim() === '') {
            throwError(`${field} is mandatory`, 400);
        }
    }

   const data= await tblHomeStats.create({
        states_covered: states_covered.trim(),
        district_served: district_served.trim(),
        villages_reached: villages_reached.trim(),
        associated_farmers: associated_farmers.trim(),
    });

    return {
        custom: true,
        status: 201,
        message: "Home statistics created successfully.",
        data
    };
});

// Get All Home Statistics
const getAllHomeStats = Exc(async (req, res) => {
    const stats = await tblHomeStats.findAll({
        order: [['createdAt', 'DESC']]
    });

    return {
        custom: true,
        status: 200,
        data: stats,
        message: "Home statistics retrieved successfully.",
    };
});


// Update Home Statistics
const updateHomeStats = Exc(async (req, res) => {
    const { id } = req.params;
    const { states_covered, district_served, villages_reached, associated_farmers } = req.body;
    
    if (!id || isNaN(id)) {
        throwError("Valid ID is required", 400);
    }

    const stat = await tblHomeStats.findByPk(id);
    
    if (!stat) {
        throwError("Home statistic not found", 404);
    }

    const updateData = {};
    if (states_covered !== undefined) updateData.states_covered = states_covered.trim();
    if (district_served !== undefined) updateData.district_served = district_served.trim();
    if (villages_reached !== undefined) updateData.villages_reached = villages_reached.trim();
    if (associated_farmers !== undefined) updateData.associated_farmers = associated_farmers.trim();

    const data=await stat.update(updateData);

    return {
        custom: true,
        status: 200,
        message: "Home statistic updated successfully.",
        data
    };
});

// Delete Home Statistics
const deleteHomeStats = Exc(async (req, res) => {
    const { id } = req.params;
    
    if (!id || isNaN(id)) {
        throwError("Valid ID is required", 400);
    }

    const stat = await tblHomeStats.findByPk(id);
    
    if (!stat) {
        throwError("Home statistic not found", 404);
    }

    await stat.destroy();

    return {
        custom: true,
        status: 200,
        message: "Home statistic deleted successfully.",
    };
});

module.exports = {
    createHomeStats,
    getAllHomeStats,
    updateHomeStats,
    deleteHomeStats
};