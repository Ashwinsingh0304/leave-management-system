const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Leave Management System API',
      version: '1.0.0',
      description: 'Enterprise Leave Management & Approval Workflow API',
      contact: {
        name: 'i-SOFTZONE',
        email: 'support@isoftzone.com',
      },
    },
    servers: [
      { url: 'http://localhost:5000/api', description: 'Development' },
      { url: 'https://your-app.render.com/api', description: 'Production' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', minLength: 6 },
          },
        },
        LeaveApplication: {
          type: 'object',
          required: ['leave_type_id', 'from_date', 'to_date', 'reason'],
          properties: {
            leave_type_id: { type: 'integer' },
            from_date: { type: 'string', format: 'date' },
            to_date: { type: 'string', format: 'date' },
            reason: { type: 'string' },
          },
        },
        ApprovalAction: {
          type: 'object',
          required: ['action'],
          properties: {
            action: { type: 'string', enum: ['approve', 'reject'] },
            remarks: { type: 'string' },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./src/routes/*.js'],
};

module.exports = swaggerJsdoc(options);
