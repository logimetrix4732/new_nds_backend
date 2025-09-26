const { tblAnnualReport, tblHRCompliance, tblPolicy, tblTender, tblTenderParticipant } = require("../models");
const Sequelize = require('sequelize');
const { Op } = require('sequelize');
const { throwError,Exc } = require('../validation/validation'); 

// GET DASHBOARD ANALYTICS
const getDashboardAnalytics = Exc(async (req, res) => {
  const { year, month } = req.query; // Optional filter parameters

  // Get total counts
  const hrComplianceCount = await tblHRCompliance.count();
  const annualReportCount = await tblAnnualReport.count();
  const policyCount = await tblPolicy.count();
  const tenderCount = await tblTender.count();
  const tenderParticipantCount = await tblTenderParticipant.count();

  // Get latest 10 tenders
  const latestTenders = await tblTender.findAll({
    order: [['createdAt', 'DESC']],
    limit: 10,
    attributes: [
      'id', 'tenderTitle', 'referenceNo', 'description', 'startDate',
      'estimatedValues', 'location', 'preBidMeeting', 'lastDateSubmission',
      'bidOpenning', 'corrigendum', 'tenderCard', 'tenderFilePath',
      'CorrigendumFilePath', 'createdAt'
    ]
  });

  // Prepare monthly data query - Default to current year if no filter
  const currentYear = new Date().getFullYear();
  const targetYear = year ? parseInt(year) : currentYear;
  
  let monthlyWhereClause = {
    createdAt: {
      [Op.and]: [
        Sequelize.where(Sequelize.fn('date_part', 'year', Sequelize.col('createdAt')), targetYear)
      ]
    }
  };

  if (month) {
    monthlyWhereClause.createdAt[Op.and].push(
      Sequelize.where(Sequelize.fn('date_part', 'month', Sequelize.col('createdAt')), parseInt(month))
    );
  }

  // Get monthly basis tender count for PostgreSQL
  const monthlyTenderData = await tblTender.findAll({
    where: monthlyWhereClause,
    attributes: [
      [Sequelize.fn('date_part', 'month', Sequelize.col('createdAt')), 'month'],
      [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
    ],
    group: [Sequelize.fn('date_part', 'month', Sequelize.col('createdAt'))],
    raw: true,
    order: [[Sequelize.fn('date_part', 'month', Sequelize.col('createdAt')), 'ASC']]
  });

  // Format monthly data with month names
  const monthNames = [
    'jan', 'feb', 'mar', 'apr', 'may', 'jun',
    'jul', 'aug', 'sep', 'oct', 'nov', 'dec'
  ];

  let formattedMonthlyData = monthlyTenderData.map(item => ({
    count: parseInt(item.count),
    month: monthNames[Math.floor(item.month) - 1] || 'unknown'
  }));

  // If no specific month filter, ensure we have data for all months of the target year
  if (!month) {
    const allMonthsData = monthNames.map((monthName, index) => {
      const existingMonth = formattedMonthlyData.find(item => item.month === monthName);
      return existingMonth || { count: 0, month: monthName };
    });
    formattedMonthlyData = allMonthsData;
  }

  // Prepare response data
  const responseData = {
    hr_compliances: hrComplianceCount,
    annaul_repost: annualReportCount,
    policies: policyCount,
    tender: tenderCount,
    TenderParticipantCount: tenderParticipantCount,
    tender_data_monthly_basis: formattedMonthlyData,
    tender_data: latestTenders
  };

  return {
    custom: true,
    status: 200,
    message: "Dashboard data retrieved successfully.",
    data: responseData
  };
});

module.exports = {
  getDashboardAnalytics
};