const {  tblUser,tblJob,tblApplicant, tblApplication,} = require("../models");
const { throwError, Exc } = require("../validation/validation");

const getAllJobs = Exc(async(req,res)=>{
  let allJobs = await tblJob.findAll({
    raw: true,
    order: [['createdAt', 'DESC']],
    // attributes:["id","JobId", "JobName", "JobLocation", "JobType", "SalaryRange", "JobExperience", "JobStatus", "EndDate"]
});
 
    return {
        custom: true,
        status: 200,
        message: `All Jobs`,
        data:allJobs
      };
})

const getParticularJobDetails = Exc(async(req,res)=>{
  let jobid = req.params.id;
  let specificJob = await tblJob.findOne({
    where:{
      id:jobid
    },
    raw: true,
    order: [['createdAt', 'DESC']],
  });
  if(!specificJob)throwError(`Job not found`, 404)
 
  return {
      custom: true,
      status: 200,
      message: `Jobs Details of ${specificJob.JobId}`,
      data:specificJob
    };
})



module.exports = {getAllJobs,getParticularJobDetails}